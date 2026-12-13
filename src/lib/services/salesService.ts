import {
  COLLECTIONS,
  executeTransaction,
  getCurrentUserId,
  getDocRef,
  getDocument,
  orderBy,
  queryDocuments,
  serverTimestamp,
} from "@/lib/firebase/firestore";
import { collection, doc } from "firebase/firestore";
import { getFirebaseDb } from "@/lib/firebase/firebase";

export interface SaleItemInput {
  productId: string;
  productName: string;
  sku?: string;
  quantity: number;
  unitPrice: number;
  gstRate: number;
  discountAmount?: number;
}

export interface SaleItemSnapshot extends SaleItemInput {
  taxableValue: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  totalAmount: number;
}

export interface CreateSaleInput {
  customerId?: string | null;
  customerName?: string;
  customerGstin?: string | null;
  isInterstate?: boolean;
  items: SaleItemInput[];
  billDiscount?: number;
  paymentMethod: string;
  amountPaid: number;
  notes?: string;
  orderId?: string | null;
  skipStockDeduction?: boolean;
}

export interface SaleRecord {
  id: string;
  invoiceNumber: string;
  customerId: string | null;
  customerName: string;
  customerGstin: string | null;
  isInterstate: boolean;
  items: SaleItemSnapshot[];
  subtotal: number;
  billDiscount: number;
  taxableTotal: number;
  cgstTotal: number;
  sgstTotal: number;
  igstTotal: number;
  gstTotal: number;
  grandTotal: number;
  amountPaid: number;
  balanceDue: number;
  paymentMethod: string;
  status: "COMPLETED" | "CANCELLED" | "RETURNED" | "PARTIAL_RETURN";
  notes?: string;
  orderId?: string | null;
  createdAt?: unknown;
  updatedAt?: unknown;
}

function toPaise(amount: number): number {
  return Math.round(amount * 100);
}

function fromPaise(paise: number): number {
  return Math.round(paise) / 100;
}

export function calculateSaleTotals(
  items: SaleItemInput[],
  billDiscount = 0,
  isInterstate = false
) {
  let subtotalPaise = 0;
  let taxableTotalPaise = 0;
  let cgstTotalPaise = 0;
  let sgstTotalPaise = 0;
  let igstTotalPaise = 0;

  const snapshots: SaleItemSnapshot[] = items.map((item) => {
    const lineGrossPaise = toPaise(item.unitPrice) * item.quantity;
    const itemDiscountPaise = toPaise(item.discountAmount ?? 0);
    const taxablePaise = Math.max(0, lineGrossPaise - itemDiscountPaise);
    const gstPaise = Math.round((taxablePaise * item.gstRate) / 100);

    const cgstPaise = isInterstate ? 0 : Math.floor(gstPaise / 2);
    const sgstPaise = isInterstate ? 0 : gstPaise - cgstPaise;
    const igstPaise = isInterstate ? gstPaise : 0;
    const totalPaise = taxablePaise + gstPaise;

    subtotalPaise += lineGrossPaise;
    taxableTotalPaise += taxablePaise;
    cgstTotalPaise += cgstPaise;
    sgstTotalPaise += sgstPaise;
    igstTotalPaise += igstPaise;

    return {
      ...item,
      taxableValue: fromPaise(taxablePaise),
      cgstAmount: fromPaise(cgstPaise),
      sgstAmount: fromPaise(sgstPaise),
      igstAmount: fromPaise(igstPaise),
      totalAmount: fromPaise(totalPaise),
    };
  });

  const billDiscountPaise = toPaise(billDiscount);
  const gstTotalPaise = cgstTotalPaise + sgstTotalPaise + igstTotalPaise;
  const grandTotalPaise = Math.max(
    0,
    taxableTotalPaise + gstTotalPaise - billDiscountPaise
  );

  return {
    items: snapshots,
    subtotal: fromPaise(subtotalPaise),
    billDiscount: fromPaise(billDiscountPaise),
    taxableTotal: fromPaise(taxableTotalPaise),
    cgstTotal: fromPaise(cgstTotalPaise),
    sgstTotal: fromPaise(sgstTotalPaise),
    igstTotal: fromPaise(igstTotalPaise),
    gstTotal: fromPaise(gstTotalPaise),
    grandTotal: fromPaise(grandTotalPaise),
  };
}

export async function getSales(): Promise<SaleRecord[]> {
  return queryDocuments<SaleRecord>(
    COLLECTIONS.SALES,
    orderBy("createdAt", "desc")
  );
}

export async function getSaleById(id: string): Promise<SaleRecord | null> {
  return getDocument<SaleRecord>(COLLECTIONS.SALES, id);
}

export async function createSale(input: CreateSaleInput): Promise<SaleRecord> {
  const db = getFirebaseDb();
  const counterRef = getDocRef(COLLECTIONS.INVOICE_COUNTERS, "sales");
  const saleRef = doc(collection(db, COLLECTIONS.SALES));

  const totals = calculateSaleTotals(
    input.items,
    input.billDiscount ?? 0,
    input.isInterstate ?? false
  );

  return executeTransaction(async (tx) => {
    const uid = getCurrentUserId();
    const counterSnap = await tx.get(counterRef);
    const currentSeq = counterSnap.exists()
      ? Number(counterSnap.data().seq ?? 0)
      : 0;
    const nextSeq = currentSeq + 1;
    const year = new Date().getFullYear();
    const invoiceNumber = `INV-${year}-${String(nextSeq).padStart(5, "0")}`;

    if (!input.skipStockDeduction) {
      for (const item of input.items) {
        const productRef = getDocRef(COLLECTIONS.PRODUCTS, item.productId);
        const productSnap = await tx.get(productRef);
        if (!productSnap.exists()) {
          throw new Error(`Product ${item.productName} not found`);
        }
        const data = productSnap.data();
        const prevStock = Number(data.stockQuantity ?? data.currentStock ?? 0);
        const newStock = prevStock - item.quantity;
        if (newStock < 0) {
          throw new Error(
            `Insufficient stock for ${item.productName}. Available: ${prevStock}`
          );
        }

        tx.update(productRef, {
          stockQuantity: newStock,
          currentStock: newStock,
          updatedBy: uid,
          updatedAt: serverTimestamp(),
        });

        const movementRef = doc(collection(db, COLLECTIONS.STOCK_MOVEMENTS));
        tx.set(movementRef, {
          productId: item.productId,
          productName: item.productName,
          sku: item.sku || "",
          type: "SALE",
          quantityDelta: -item.quantity,
          previousStock: prevStock,
          newStock,
          referenceId: saleRef.id,
          referenceType: "SALE",
          reason: `Invoice ${invoiceNumber}`,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }

    const balanceDue = Math.max(0, totals.grandTotal - input.amountPaid);

    const saleDoc: Omit<SaleRecord, "id"> & { createdBy: string | null; updatedBy: string | null } = {
      invoiceNumber,
      customerId: input.customerId || null,
      customerName: input.customerName || "Walk-in Customer",
      customerGstin: input.customerGstin || null,
      isInterstate: input.isInterstate ?? false,
      ...totals,
      amountPaid: input.amountPaid,
      balanceDue,
      paymentMethod: input.paymentMethod,
      status: "COMPLETED",
      notes: input.notes || "",
      orderId: input.orderId || null,
      createdBy: uid,
      updatedBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    tx.set(counterRef, { seq: nextSeq, updatedAt: serverTimestamp() }, { merge: true });
    tx.set(saleRef, saleDoc);

    if (input.customerId && balanceDue > 0) {
      const custRef = getDocRef(COLLECTIONS.CUSTOMERS, input.customerId);
      const custSnap = await tx.get(custRef);
      if (custSnap.exists()) {
        const prevDue = Number(custSnap.data().outstandingBalance ?? 0);
        tx.update(custRef, {
          outstandingBalance: prevDue + balanceDue,
          updatedAt: serverTimestamp(),
        });
      }
    }

    return { id: saleRef.id, ...saleDoc };
  });
}

export async function cancelSale(saleId: string): Promise<void> {
  const db = getFirebaseDb();
  const saleRef = getDocRef(COLLECTIONS.SALES, saleId);

  await executeTransaction(async (tx) => {
    const saleSnap = await tx.get(saleRef);
    if (!saleSnap.exists()) {
      throw new Error("Sale not found");
    }
    const sale = saleSnap.data() as SaleRecord;
    if (sale.status === "CANCELLED") {
      throw new Error("Sale is already cancelled");
    }

    for (const item of sale.items) {
      const productRef = getDocRef(COLLECTIONS.PRODUCTS, item.productId);
      const productSnap = await tx.get(productRef);
      if (productSnap.exists()) {
        const data = productSnap.data();
        const prevStock = Number(data.stockQuantity ?? data.currentStock ?? 0);
        const newStock = prevStock + item.quantity;
        tx.update(productRef, {
          stockQuantity: newStock,
          currentStock: newStock,
          updatedBy: getCurrentUserId(),
          updatedAt: serverTimestamp(),
        });

        const movementRef = doc(collection(db, COLLECTIONS.STOCK_MOVEMENTS));
        tx.set(movementRef, {
          productId: item.productId,
          productName: item.productName,
          sku: item.sku || "",
          type: "SALES_RETURN",
          quantityDelta: item.quantity,
          previousStock: prevStock,
          newStock,
          referenceId: saleId,
          referenceType: "SALE_CANCEL",
          reason: `Cancelled Invoice ${sale.invoiceNumber}`,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }

    tx.update(saleRef, {
      status: "CANCELLED",
      updatedAt: serverTimestamp(),
    });
  });
}
