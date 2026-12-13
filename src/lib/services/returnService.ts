import {
  COLLECTIONS,
  executeTransaction,
  getCurrentUserId,
  getDocRef,
  orderBy,
  queryDocuments,
  serverTimestamp,
} from "@/lib/firebase/firestore";
import { collection, doc } from "firebase/firestore";
import { getFirebaseDb } from "@/lib/firebase/firebase";

export type ReturnType = "SALES_RETURN" | "PURCHASE_RETURN";

export interface ReturnItemInput {
  productId: string;
  productName: string;
  hsnCode?: string;
  quantity: number;
  unitPrice: number;
  gstRate: number;
  discountAmount?: number;
}

export interface ReturnRecord {
  id: string;
  returnNumber: string;
  returnType: ReturnType;
  referenceId: string;
  referenceInvoiceNumber: string;
  partyId?: string | null;
  partyName: string;
  partyGstin?: string | null;
  items: ReturnItemInput[];
  subtotal: number;
  gstTotal: number;
  grandTotal: number;
  totalReturnedCount?: number;
  explanation: string;
  returnDate: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export async function getReturns(): Promise<ReturnRecord[]> {
  return queryDocuments<ReturnRecord>(
    COLLECTIONS.RETURNS,
    orderBy("createdAt", "desc")
  );
}

export async function createSalesReturn(input: {
  saleId: string;
  invoiceNumber: string;
  customerId?: string | null;
  customerName: string;
  customerGstin?: string | null;
  items: ReturnItemInput[];
  explanation: string;
}): Promise<ReturnRecord> {
  const db = getFirebaseDb();
  const counterRef = getDocRef(COLLECTIONS.INVOICE_COUNTERS, "sales_returns");
  const returnRef = doc(collection(db, COLLECTIONS.RETURNS));

  let subtotal = 0;
  let gstTotal = 0;
  for (const it of input.items) {
    const line = Math.max(0, it.unitPrice * it.quantity - (it.discountAmount || 0));
    const gst = (line * (it.gstRate || 0)) / 100;
    subtotal += line;
    gstTotal += gst;
  }
  const grandTotal = Math.round((subtotal + gstTotal) * 100) / 100;
  const totalReturnedCount = input.items.reduce((s, it) => s + (Number(it.quantity) || 0), 0);
  const returnDate = new Date().toISOString().split("T")[0];

  return executeTransaction(async (tx) => {
    const uid = getCurrentUserId();
    const counterSnap = await tx.get(counterRef);
    const seq = counterSnap.exists() ? Number(counterSnap.data().seq ?? 0) + 1 : 1;
    const returnNumber = `CN-${new Date().getFullYear()}-${String(seq).padStart(5, "0")}`;

    const prodSnaps = await Promise.all(
      input.items.map((it) => tx.get(getDocRef(COLLECTIONS.PRODUCTS, it.productId)))
    );

    input.items.forEach((it, idx) => {
      const snap = prodSnaps[idx];
      if (!snap.exists()) return;
      const data = snap.data();
      const prevStock = Number(data.stockQuantity ?? data.currentStock ?? 0);
      const newStock = prevStock + it.quantity;

      tx.update(getDocRef(COLLECTIONS.PRODUCTS, it.productId), {
        stockQuantity: newStock,
        currentStock: newStock,
        updatedBy: uid,
        updatedAt: serverTimestamp(),
      });

      const movRef = doc(collection(db, COLLECTIONS.STOCK_MOVEMENTS));
      tx.set(movRef, {
        productId: it.productId,
        productName: it.productName,
        sku: "",
        type: "SALES_RETURN",
        quantityDelta: it.quantity,
        previousStock: prevStock,
        newStock,
        referenceId: returnRef.id,
        referenceType: "SALES_RETURN",
        reason: `${returnNumber}: ${input.explanation}`,
        createdBy: uid,
        updatedBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    const record: Omit<ReturnRecord, "id"> & {
      createdBy: string | null;
      updatedBy: string | null;
    } = {
      returnNumber,
      returnType: "SALES_RETURN",
      referenceId: input.saleId,
      referenceInvoiceNumber: input.invoiceNumber,
      partyId: input.customerId || null,
      partyName: input.customerName || "Walk-in Customer",
      partyGstin: input.customerGstin || null,
      items: input.items,
      subtotal,
      gstTotal,
      grandTotal,
      totalReturnedCount,
      explanation: input.explanation,
      returnDate,
      createdBy: uid,
      updatedBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    tx.set(counterRef, { seq, updatedAt: serverTimestamp() }, { merge: true });
    tx.set(returnRef, record);

    return { id: returnRef.id, ...record };
  });
}

export async function createPurchaseReturn(input: {
  purchaseId: string;
  purchaseInvoiceNumber: string;
  supplierId: string;
  supplierName: string;
  items: ReturnItemInput[];
  explanation: string;
}): Promise<ReturnRecord> {
  const db = getFirebaseDb();
  const counterRef = getDocRef(COLLECTIONS.INVOICE_COUNTERS, "purchase_returns");
  const returnRef = doc(collection(db, COLLECTIONS.RETURNS));

  let subtotal = 0;
  let gstTotal = 0;
  for (const it of input.items) {
    const line = Math.max(0, it.unitPrice * it.quantity - (it.discountAmount || 0));
    const gst = (line * (it.gstRate || 0)) / 100;
    subtotal += line;
    gstTotal += gst;
  }
  const grandTotal = Math.round((subtotal + gstTotal) * 100) / 100;
  const totalReturnedCount = input.items.reduce((s, it) => s + (Number(it.quantity) || 0), 0);
  const returnDate = new Date().toISOString().split("T")[0];

  return executeTransaction(async (tx) => {
    const uid = getCurrentUserId();
    const counterSnap = await tx.get(counterRef);
    const seq = counterSnap.exists() ? Number(counterSnap.data().seq ?? 0) + 1 : 1;
    const returnNumber = `DN-${new Date().getFullYear()}-${String(seq).padStart(5, "0")}`;

    const prodSnaps = await Promise.all(
      input.items.map((it) => tx.get(getDocRef(COLLECTIONS.PRODUCTS, it.productId)))
    );
    const supSnap =
      input.supplierId && input.supplierId !== "MULTIPLE"
        ? await tx.get(getDocRef(COLLECTIONS.SUPPLIERS, input.supplierId))
        : null;

    input.items.forEach((it, idx) => {
      const snap = prodSnaps[idx];
      if (!snap.exists()) return;
      const data = snap.data();
      const prevStock = Number(data.stockQuantity ?? data.currentStock ?? 0);
      const newStock = Math.max(0, prevStock - it.quantity);

      tx.update(getDocRef(COLLECTIONS.PRODUCTS, it.productId), {
        stockQuantity: newStock,
        currentStock: newStock,
        updatedBy: uid,
        updatedAt: serverTimestamp(),
      });

      const movRef = doc(collection(db, COLLECTIONS.STOCK_MOVEMENTS));
      tx.set(movRef, {
        productId: it.productId,
        productName: it.productName,
        sku: "",
        type: "PURCHASE_RETURN",
        quantityDelta: -it.quantity,
        previousStock: prevStock,
        newStock,
        referenceId: returnRef.id,
        referenceType: "PURCHASE_RETURN",
        reason: `${returnNumber}: ${input.explanation}`,
        createdBy: uid,
        updatedBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    if (supSnap && supSnap.exists()) {
      const prevPayable = Number(supSnap.data().outstandingPayable ?? 0);
      tx.update(getDocRef(COLLECTIONS.SUPPLIERS, input.supplierId), {
        outstandingPayable: Math.max(0, prevPayable - grandTotal),
        updatedBy: uid,
        updatedAt: serverTimestamp(),
      });
    }

    const record: Omit<ReturnRecord, "id"> & {
      createdBy: string | null;
      updatedBy: string | null;
    } = {
      returnNumber,
      returnType: "PURCHASE_RETURN",
      referenceId: input.purchaseId,
      referenceInvoiceNumber: input.purchaseInvoiceNumber,
      partyId: input.supplierId || null,
      partyName: input.supplierName || "Supplier",
      partyGstin: null,
      items: input.items,
      subtotal,
      gstTotal,
      grandTotal,
      totalReturnedCount,
      explanation: input.explanation,
      returnDate,
      createdBy: uid,
      updatedBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    tx.set(counterRef, { seq, updatedAt: serverTimestamp() }, { merge: true });
    tx.set(returnRef, record);

    return { id: returnRef.id, ...record };
  });
}
