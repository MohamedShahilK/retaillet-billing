import {
  COLLECTIONS,
  deleteDocument,
  executeTransaction,
  getCurrentUserId,
  getDocRef,
  getDocument,
  orderBy,
  queryDocuments,
  serverTimestamp,
  updateDocument,
} from "@/lib/firebase/firestore";
import { collection, doc } from "firebase/firestore";
import { getFirebaseDb } from "@/lib/firebase/firebase";
import { createSale, type SaleItemInput, type SaleRecord } from "./salesService";

export type OrderStatus = "PENDING" | "COMPLETED" | "CANCELLED";

export interface OrderRecord {
  id: string;
  customerId: string | null;
  customerName: string;
  items: SaleItemInput[];
  totalAmount: number;
  status: OrderStatus;
  convertedSaleId?: string | null;
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export async function getOrders(): Promise<OrderRecord[]> {
  return queryDocuments<OrderRecord>(
    COLLECTIONS.ORDERS,
    orderBy("createdAt", "desc")
  );
}

export async function getOrderById(id: string): Promise<OrderRecord | null> {
  return getDocument<OrderRecord>(COLLECTIONS.ORDERS, id);
}

export async function createOrder(
  data: Omit<OrderRecord, "id" | "status" | "convertedSaleId">
): Promise<string> {
  const db = getFirebaseDb();
  const orderRef = doc(collection(db, COLLECTIONS.ORDERS));

  await executeTransaction(async (tx) => {
    const uid = getCurrentUserId();

    for (const item of data.items) {
      const productRef = getDocRef(COLLECTIONS.PRODUCTS, item.productId);
      const productSnap = await tx.get(productRef);
      if (!productSnap.exists()) {
        throw new Error(`Product ${item.productName} not found`);
      }
      const pData = productSnap.data();
      const prevStock = Number(pData.stockQuantity ?? pData.currentStock ?? 0);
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
        referenceId: orderRef.id,
        referenceType: "ORDER",
        reason: `Order for ${data.customerName}`,
        createdBy: uid,
        updatedBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    tx.set(orderRef, {
      ...data,
      status: "PENDING",
      convertedSaleId: null,
      createdBy: uid,
      updatedBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });

  return orderRef.id;
}

export async function updateOrderStatus(
  id: string,
  status: OrderStatus
): Promise<void> {
  if (status !== "CANCELLED") {
    await updateDocument(COLLECTIONS.ORDERS, id, { status });
    return;
  }

  const db = getFirebaseDb();
  const orderRef = getDocRef(COLLECTIONS.ORDERS, id);

  await executeTransaction(async (tx) => {
    const uid = getCurrentUserId();
    const orderSnap = await tx.get(orderRef);
    if (!orderSnap.exists()) throw new Error("Order not found");
    const order = orderSnap.data() as OrderRecord;
    if (order.status === "CANCELLED") return;

    for (const item of order.items || []) {
      const productRef = getDocRef(COLLECTIONS.PRODUCTS, item.productId);
      const productSnap = await tx.get(productRef);
      if (productSnap.exists()) {
        const pData = productSnap.data();
        const prevStock = Number(pData.stockQuantity ?? pData.currentStock ?? 0);
        const newStock = prevStock + item.quantity;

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
          type: "SALES_RETURN",
          quantityDelta: item.quantity,
          previousStock: prevStock,
          newStock,
          referenceId: id,
          referenceType: "ORDER_CANCEL",
          reason: `Cancelled Order ${id}`,
          createdBy: uid,
          updatedBy: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }

    tx.update(orderRef, {
      status: "CANCELLED",
      updatedBy: uid,
      updatedAt: serverTimestamp(),
    });
  });
}

export async function updateOrder(
  id: string,
  data: Partial<Omit<OrderRecord, "id">>
): Promise<void> {
  await updateDocument(COLLECTIONS.ORDERS, id, data);
}

export async function deleteOrder(id: string): Promise<void> {
  await deleteDocument(COLLECTIONS.ORDERS, id);
}

export async function convertOrderToSale(params: {
  orderId: string;
  paymentMethod: string;
  amountPaid: number;
  isInterstate?: boolean;
}): Promise<SaleRecord> {
  const order = await getOrderById(params.orderId);
  if (!order) throw new Error("Order not found");
  if (order.status === "COMPLETED" && order.convertedSaleId) {
    throw new Error("Order is already converted to a sale");
  }
  if (order.status === "CANCELLED") {
    throw new Error("Cannot convert a cancelled order");
  }

  // Stock was already deducted when the order was created
  const sale = await createSale({
    customerId: order.customerId,
    customerName: order.customerName,
    items: order.items,
    paymentMethod: params.paymentMethod,
    amountPaid: params.amountPaid,
    isInterstate: params.isInterstate ?? false,
    orderId: order.id,
    skipStockDeduction: true,
  });

  await updateDocument(COLLECTIONS.ORDERS, order.id, {
    status: "COMPLETED",
    convertedSaleId: sale.id,
  });

  return sale;
}
