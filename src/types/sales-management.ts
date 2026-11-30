/**
 * @fileoverview Domain Types & Interfaces for Sales & Order Management
 * @module types/sales-management
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI Standards v1.2.0 (STANDARDS.md)
 * - Strict typing for Order, OrderItem, OrderStatus, SalesReturn, and SalesMetrics
 * - Complete coverage for advance bookings, B2B wholesale, fulfillment tracking,
 *   automated stock reversals, and sales return restocking conditions.
 *
 * @author Senior Development Team
 */

/**
 * High-level order fulfillment and lifecycle status.
 *
 * - `pending`: Booked / advance order awaiting payment or fulfillment. Reserved stock.
 * - `processing`: Order accepted, warehouse picking / preparing.
 * - `packed`: Goods boxed with packing slip, awaiting courier or pickup.
 * - `dispatched`: Shipped with logistics carrier or out for local retail delivery.
 * - `delivered`: Delivered to recipient, awaiting invoice confirmation.
 * - `completed`: Fulfilled and converted to paid invoice with settled ledger.
 * - `cancelled`: Cancelled prior to delivery with automated inventory stock reversal.
 * - `returned`: Processed for sales return, refund, or store credit with restocking.
 */
export type OrderStatus =
  | "pending"
  | "processing"
  | "packed"
  | "dispatched"
  | "delivered"
  | "completed"
  | "cancelled"
  | "returned";

/**
 * Business channel origin for retail order workflows.
 */
export type OrderType =
  | "walk_in"
  | "online"
  | "phone_booking"
  | "advance_booking"
  | "b2b_wholesale";

/**
 * Financial settlement status of an order.
 */
export type PaymentStatus =
  | "unpaid"
  | "partially_paid"
  | "paid"
  | "refunded";

/**
 * Accepted payment modes for order checkout and refunds.
 */
export type PaymentMethod =
  | "cash"
  | "credit_card"
  | "debit_card"
  | "bank_transfer"
  | "store_credit"
  | "upi";

/**
 * Sequential visual tracking milestones.
 */
export type FulfillmentStage =
  | "placed"
  | "payment_verified"
  | "packed"
  | "dispatched"
  | "delivered";

/**
 * Individual tracking step with milestone timestamps and statuses.
 */
export interface FulfillmentStep {
  stage: FulfillmentStage;
  label: string;
  completed: boolean;
  current: boolean;
  timestamp?: string;
  note?: string;
}

/**
 * Shipping and billing address details.
 */
export interface AddressDetails {
  street: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
}

/**
 * Customer profile attached to an order.
 */
export interface CustomerInfo {
  id: string;
  name: string;
  email: string;
  phone: string;
  company?: string;
  taxId?: string; // GSTIN or Tax ID for B2B wholesale orders
  billingAddress?: AddressDetails;
  shippingAddress?: AddressDetails;
}

/**
 * Product item within an order line.
 */
export interface OrderItem {
  id: string;
  productId: string;
  sku: string;
  name: string;
  category: string;
  unitPrice: number;
  quantity: number;
  taxRate: number; // e.g. 0.05 for 5% tax
  discount: number; // discount amount in USD
  subtotal: number; // quantity * unitPrice - discount
  taxAmount: number; // calculated tax
  total: number; // subtotal + taxAmount
  reservedStock: number;
  stockStatus: "in_stock" | "low_stock" | "reserved" | "restocked";
}

/**
 * Primary Order entity model representing bookings, wholesale, and retail orders.
 */
export interface Order {
  id: string;
  orderNumber: string; // e.g. ORD-2026-1042
  invoiceNumber?: string; // Generated on conversion: e.g. INV-2026-9021
  invoiceConvertedAt?: string;
  customer: CustomerInfo;
  items: OrderItem[];
  status: OrderStatus;
  orderType: OrderType;
  orderDate: string; // ISO 8601 or formatted string
  deliveryDate?: string;
  shippingMethod: "standard_delivery" | "express_courier" | "store_pickup" | "freight_cargo";
  shippingAddress?: string;
  billingAddress?: string;
  subtotal: number;
  taxTotal: number;
  discountTotal: number;
  shippingFee: number;
  totalAmount: number;
  depositAmount: number; // Advance payment deposited
  balanceDue: number; // totalAmount - depositAmount
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  trackingSteps: FulfillmentStep[];
  cancellationReason?: string;
  cancelledAt?: string;
  stockReversed?: boolean; // True when inventory ledger was replenished automatically
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Categorical reasons for product returns.
 */
export type ReturnReason =
  | "defective"
  | "wrong_item"
  | "customer_regret"
  | "transit_damage"
  | "expired"
  | "size_fit_issue";

/**
 * Physical grading of returned item determining inventory destination.
 * - `resellable`: Returned to available inventory ledger.
 * - `damaged`: Diverted to damaged goods quarantine / manufacturer RMA.
 * - `refurbish`: Diverted to service / repackaging.
 */
export type RestockingCondition = "resellable" | "damaged" | "refurbish";

/**
 * Refund method chosen for sales return settlement.
 */
export type RefundMethod =
  | "original_payment"
  | "store_credit"
  | "cash"
  | "bank_transfer";

/**
 * Line item in a sales return voucher.
 */
export interface SalesReturnItem {
  orderItemId: string;
  productId: string;
  name: string;
  sku: string;
  quantityReturned: number;
  unitPrice: number;
  refundAmount: number;
  condition: RestockingCondition;
  reason: ReturnReason;
  notes?: string;
}

/**
 * Sales Return entity record.
 */
export interface SalesReturn {
  id: string;
  returnNumber: string; // e.g. RET-2026-0318
  orderId: string;
  orderNumber: string;
  customer: CustomerInfo;
  returnDate: string;
  items: SalesReturnItem[];
  totalRefundAmount: number;
  restockingFee: number;
  netRefundAmount: number;
  refundMethod: RefundMethod;
  status: "pending" | "approved" | "processed" | "rejected";
  restockedToInventory: boolean;
  notes?: string;
  createdAt: string;
}

/**
 * Category breakdown item for sales analytics.
 */
export interface CategorySalesMetric {
  category: string;
  sales: number;
  units: number;
  percentage: number;
  color: string;
}

/**
 * Time-series trend entry for sales charts.
 */
export interface SalesTrendPoint {
  date: string;
  sales: number;
  orders: number;
  averageValue: number;
}

/**
 * Aggregated sales & order business performance metrics.
 */
export interface SalesMetrics {
  totalSalesVolume: number;
  totalOrdersCount: number;
  pendingOrdersCount: number;
  completedOrdersCount: number;
  cancelledOrdersCount: number;
  returnedOrdersCount: number;
  totalReturnsAmount: number;
  averageOrderValue: number;
  orderToInvoiceConversionRate: number; // 0 - 100 percentage
  topSellingCategories: CategorySalesMetric[];
  recentTrend: SalesTrendPoint[];
}

export interface CatalogProduct {
  id: string;
  name: string;
  sku: string;
  category: string;
  unitPrice: number;
  availableStock: number;
  taxRate: number;
}

/**
 * Table filter parameters for Sales & Orders view.
 */
export interface OrderFilterParams {
  searchQuery?: string;
  status?: OrderStatus | "all";
  orderType?: OrderType | "all";
  paymentStatus?: PaymentStatus | "all";
  dateRange?: string;
}
