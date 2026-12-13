import {
  COLLECTIONS,
  createDocument,
  deleteDocument,
  getDocument,
  orderBy,
  queryDocuments,
  updateDocument,
} from "@/lib/firebase/firestore";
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
  return createDocument(COLLECTIONS.ORDERS, {
    ...data,
    status: "PENDING",
    convertedSaleId: null,
  });
}

export async function updateOrderStatus(
  id: string,
  status: OrderStatus
): Promise<void> {
  await updateDocument(COLLECTIONS.ORDERS, id, { status });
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

  const sale = await createSale({
    customerId: order.customerId,
    customerName: order.customerName,
    items: order.items,
    paymentMethod: params.paymentMethod,
    amountPaid: params.amountPaid,
    isInterstate: params.isInterstate ?? false,
    orderId: order.id,
    skipStockDeduction: false,
  });

  await updateDocument(COLLECTIONS.ORDERS, order.id, {
    status: "COMPLETED",
    convertedSaleId: sale.id,
  });

  return sale;
}
