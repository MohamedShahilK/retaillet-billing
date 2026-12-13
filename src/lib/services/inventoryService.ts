import {
  COLLECTIONS,
  executeTransaction,
  getCurrentUserId,
  getDocRef,
  orderBy,
  queryDocuments,
  serverTimestamp,
  where,
} from "@/lib/firebase/firestore";
import { doc, collection } from "firebase/firestore";
import { getFirebaseDb } from "@/lib/firebase/firebase";

export type StockMovementType =
  | "SALE"
  | "PURCHASE"
  | "ADJUSTMENT_IN"
  | "ADJUSTMENT_OUT"
  | "DAMAGED"
  | "SALES_RETURN"
  | "PURCHASE_RETURN"
  | "OPENING";

export interface StockMovementRecord {
  id?: string;
  productId: string;
  productName: string;
  sku?: string;
  type: StockMovementType;
  quantityDelta: number;
  previousStock: number;
  newStock: number;
  referenceId?: string;
  referenceType?: string;
  reason?: string;
  createdAt?: unknown;
}

export async function getStockMovements(
  productId?: string
): Promise<StockMovementRecord[]> {
  if (productId) {
    const rows = await queryDocuments<StockMovementRecord>(
      COLLECTIONS.STOCK_MOVEMENTS,
      where("productId", "==", productId)
    );
    return rows.sort((a, b) => {
      const ta =
        a.createdAt && typeof (a.createdAt as { toMillis?: () => number }).toMillis === "function"
          ? (a.createdAt as { toMillis: () => number }).toMillis()
          : 0;
      const tb =
        b.createdAt && typeof (b.createdAt as { toMillis?: () => number }).toMillis === "function"
          ? (b.createdAt as { toMillis: () => number }).toMillis()
          : 0;
      return tb - ta;
    });
  }
  return queryDocuments<StockMovementRecord>(
    COLLECTIONS.STOCK_MOVEMENTS,
    orderBy("createdAt", "desc")
  );
}

export async function adjustProductStock(params: {
  productId: string;
  quantityDelta: number;
  type: StockMovementType;
  reason?: string;
  referenceId?: string;
  referenceType?: string;
}): Promise<{ previousStock: number; newStock: number }> {
  const db = getFirebaseDb();
  const productRef = getDocRef(COLLECTIONS.PRODUCTS, params.productId);
  const movementRef = doc(collection(db, COLLECTIONS.STOCK_MOVEMENTS));

  return executeTransaction(async (tx) => {
    const productSnap = await tx.get(productRef);
    if (!productSnap.exists()) {
      throw new Error(`Product ${params.productId} not found`);
    }

    const data = productSnap.data();
    const previousStock = Number(data.stockQuantity ?? data.currentStock ?? 0);
    const newStock = previousStock + params.quantityDelta;

    if (newStock < 0) {
      throw new Error(
        `Insufficient stock for ${data.name || params.productId}. Available: ${previousStock}`
      );
    }

    const uid = getCurrentUserId();
    tx.update(productRef, {
      stockQuantity: newStock,
      currentStock: newStock,
      updatedBy: uid,
      updatedAt: serverTimestamp(),
    });

    tx.set(movementRef, {
      productId: params.productId,
      productName: data.name || "",
      sku: data.sku || "",
      type: params.type,
      quantityDelta: params.quantityDelta,
      previousStock,
      newStock,
      referenceId: params.referenceId || null,
      referenceType: params.referenceType || "MANUAL",
      reason: params.reason || "",
      createdBy: uid,
      updatedBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return { previousStock, newStock };
  });
}
