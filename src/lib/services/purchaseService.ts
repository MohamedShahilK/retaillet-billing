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

export interface PurchaseItemInput {
  productId: string;
  productName: string;
  sku?: string;
  quantity: number;
  unitCost: number;
  gstRate: number;
  supplierId?: string;
  supplierName?: string;
}

export interface SupplierAllocation {
  supplierId: string;
  supplierName: string;
  subtotal: number;
  gstTotal: number;
  grandTotal: number;
}

export interface PurchaseRecord {
  id: string;
  mode: "SINGLE" | "MULTIPLE";
  supplierId: string;
  supplierName: string;
  supplierAllocations?: SupplierAllocation[];
  invoiceNumber: string;
  purchaseDate?: string;
  items: PurchaseItemInput[];
  subtotal: number;
  gstTotal: number;
  grandTotal: number;
  amountPaid: number;
  balanceDue: number;
  notes?: string;
  status: "COMPLETED" | "RETURNED";
  createdAt?: unknown;
  updatedAt?: unknown;
}

export async function getPurchases(): Promise<PurchaseRecord[]> {
  return queryDocuments<PurchaseRecord>(
    COLLECTIONS.PURCHASES,
    orderBy("createdAt", "desc")
  );
}

export async function getPurchaseById(id: string): Promise<PurchaseRecord | null> {
  return getDocument<PurchaseRecord>(COLLECTIONS.PURCHASES, id);
}

export async function createPurchase(input: {
  mode?: "SINGLE" | "MULTIPLE";
  supplierId: string;
  supplierName: string;
  invoiceNumber: string;
  purchaseDate?: string;
  items: PurchaseItemInput[];
  amountPaid: number;
  notes?: string;
}): Promise<string> {
  const db = getFirebaseDb();
  const purchaseRef = doc(collection(db, COLLECTIONS.PURCHASES));
  const mode = input.mode || "SINGLE";

  let subtotal = 0;
  let gstTotal = 0;
  const allocationMap = new Map<string, SupplierAllocation>();

  for (const item of input.items) {
    const line = item.unitCost * item.quantity;
    const gst = (line * item.gstRate) / 100;
    subtotal += line;
    gstTotal += gst;

    const supId = mode === "MULTIPLE" ? item.supplierId || "" : input.supplierId;
    const supName =
      mode === "MULTIPLE" ? item.supplierName || "Unknown Supplier" : input.supplierName;

    if (supId) {
      const existing = allocationMap.get(supId) || {
        supplierId: supId,
        supplierName: supName,
        subtotal: 0,
        gstTotal: 0,
        grandTotal: 0,
      };
      existing.subtotal += line;
      existing.gstTotal += gst;
      existing.grandTotal += line + gst;
      allocationMap.set(supId, existing);
    }
  }

  const grandTotal = Math.round((subtotal + gstTotal) * 100) / 100;
  const balanceDue = Math.max(0, Math.round((grandTotal - input.amountPaid) * 100) / 100);
  const supplierAllocations = Array.from(allocationMap.values());

  await executeTransaction(async (tx) => {
    const uid = getCurrentUserId();

    // Pre-read all product docs and supplier docs before writes (Firestore transaction rule)
    const productReads = await Promise.all(
      input.items.map((item) => tx.get(getDocRef(COLLECTIONS.PRODUCTS, item.productId)))
    );
    const supplierReads = await Promise.all(
      supplierAllocations.map((alloc) =>
        tx.get(getDocRef(COLLECTIONS.SUPPLIERS, alloc.supplierId))
      )
    );

    input.items.forEach((item, idx) => {
      const productSnap = productReads[idx];
      if (!productSnap.exists()) {
        throw new Error(`Product ${item.productName} not found`);
      }
      const data = productSnap.data();
      const prevStock = Number(data.stockQuantity ?? data.currentStock ?? 0);
      const newStock = prevStock + item.quantity;
      const productRef = getDocRef(COLLECTIONS.PRODUCTS, item.productId);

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
        type: "PURCHASE",
        quantityDelta: item.quantity,
        previousStock: prevStock,
        newStock,
        referenceId: purchaseRef.id,
        referenceType: "PURCHASE",
        reason: `Purchase ${input.invoiceNumber}`,
        createdBy: uid,
        updatedBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    if (balanceDue > 0 && grandTotal > 0) {
      supplierAllocations.forEach((alloc, idx) => {
        const supSnap = supplierReads[idx];
        if (!supSnap.exists()) return;
        const shareRatio = alloc.grandTotal / grandTotal;
        const allocDue = Math.round(balanceDue * shareRatio * 100) / 100;
        const prevPayable = Number(supSnap.data().outstandingPayable ?? 0);
        tx.update(getDocRef(COLLECTIONS.SUPPLIERS, alloc.supplierId), {
          outstandingPayable: prevPayable + allocDue,
          updatedBy: uid,
          updatedAt: serverTimestamp(),
        });
      });
    }

    const summarySupplierNames =
      mode === "MULTIPLE"
        ? supplierAllocations.map((a) => a.supplierName).join(", ")
        : input.supplierName;

    tx.set(purchaseRef, {
      mode,
      supplierId: mode === "SINGLE" ? input.supplierId : "MULTIPLE",
      supplierName: summarySupplierNames,
      supplierAllocations,
      invoiceNumber: input.invoiceNumber,
      purchaseDate: input.purchaseDate || new Date().toISOString().split("T")[0],
      items: input.items,
      subtotal,
      gstTotal,
      grandTotal,
      amountPaid: input.amountPaid,
      balanceDue,
      notes: input.notes || "",
      status: "COMPLETED",
      createdBy: uid,
      updatedBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });

  return purchaseRef.id;
}
