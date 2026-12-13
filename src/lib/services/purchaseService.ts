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

export interface PurchaseItemInput {
  productId: string;
  productName: string;
  sku?: string;
  quantity: number;
  unitCost: number;
  gstRate: number;
}

export interface PurchaseRecord {
  id: string;
  supplierId: string;
  supplierName: string;
  invoiceNumber: string;
  items: PurchaseItemInput[];
  subtotal: number;
  gstTotal: number;
  grandTotal: number;
  amountPaid: number;
  balanceDue: number;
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

export async function createPurchase(input: {
  supplierId: string;
  supplierName: string;
  invoiceNumber: string;
  items: PurchaseItemInput[];
  amountPaid: number;
}): Promise<string> {
  const db = getFirebaseDb();
  const purchaseRef = doc(collection(db, COLLECTIONS.PURCHASES));

  let subtotal = 0;
  let gstTotal = 0;
  for (const item of input.items) {
    const line = item.unitCost * item.quantity;
    const gst = (line * item.gstRate) / 100;
    subtotal += line;
    gstTotal += gst;
  }
  const grandTotal = Math.round((subtotal + gstTotal) * 100) / 100;
  const balanceDue = Math.max(0, grandTotal - input.amountPaid);

  await executeTransaction(async (tx) => {
    for (const item of input.items) {
      const productRef = getDocRef(COLLECTIONS.PRODUCTS, item.productId);
      const productSnap = await tx.get(productRef);
      if (!productSnap.exists()) {
        throw new Error(`Product ${item.productName} not found`);
      }
      const prevStock = Number(productSnap.data().stockQuantity ?? 0);
      const newStock = prevStock + item.quantity;

      tx.update(productRef, {
        stockQuantity: newStock,
        costPrice: item.unitCost,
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
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    if (input.supplierId && balanceDue > 0) {
      const supRef = getDocRef(COLLECTIONS.SUPPLIERS, input.supplierId);
      const supSnap = await tx.get(supRef);
      if (supSnap.exists()) {
        const prevPayable = Number(supSnap.data().outstandingPayable ?? 0);
        tx.update(supRef, {
          outstandingPayable: prevPayable + balanceDue,
          updatedAt: serverTimestamp(),
        });
      }
    }

    const uid = getCurrentUserId();
    tx.set(purchaseRef, {
      supplierId: input.supplierId,
      supplierName: input.supplierName,
      invoiceNumber: input.invoiceNumber,
      items: input.items,
      subtotal,
      gstTotal,
      grandTotal,
      amountPaid: input.amountPaid,
      balanceDue,
      status: "COMPLETED",
      createdBy: uid,
      updatedBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });

  return purchaseRef.id;
}
