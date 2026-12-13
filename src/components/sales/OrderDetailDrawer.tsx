/**
 * @fileoverview Slide-out Drawer for Detailed Order Inspection, Tracking Stepper, and Invoice Conversion
 * @module components/sales/OrderDetailDrawer
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI Standards v1.2.0 (STANDARDS.md)
 * - Visual Fulfillment Stepper: Order Placed -> Payment Verified -> Packed -> Dispatched -> Delivered
 * - One-Click "Convert Order to Invoice" generating official invoice numbers
 * - Automated Stock Reversal indicator for cancelled orders
 * - Print-ready invoice rendering complying with STANDARDS.md Section 8
 *
 * @author Senior Development Team
 */

"use client";

import React, { useState } from "react";
import {
  X,
  FileCheck,
  RotateCcw,
  Ban,
  Printer,
  Calendar,
  Clock,
  Truck,
  CreditCard,
  Building,
  User,
  MapPin,
  CheckCircle2,
  AlertCircle,
  Package,
  Layers,
  Check,
  ChevronRight,
  ShieldCheck,
  ArrowRight,
  Receipt,
  Download,
} from "lucide-react";
import { Order, FulfillmentStage } from "@/types/sales-management";
import type { ReturnRecord } from "@/lib/services/returnService";
import { generateReturnBillPdf } from "@/lib/pdf/generateInvoicePdf";
import { formatCurrency, cn } from "@/lib/utils";

export interface OrderDetailDrawerProps {
  /** The order being inspected, or null if drawer is closed */
  order: Order | null;
  /** Existing return bills for this order */
  orderReturns?: ReturnRecord[];
  /** Callback to close drawer */
  onClose: () => void;
  /** Callback to convert order to invoice */
  onConvertToInvoice: (orderId: string) => void;
  /** Callback to advance tracking status */
  onAdvanceFulfillment: (orderId: string, nextStage: FulfillmentStage) => void;
  /** Callback to cancel order */
  onCancelOrder: (order: Order) => void;
  /** Callback to initiate sales return */
  onProcessReturn: (order: Order) => void;
}

/**
 * Visual tracking stages in sequential order
 */
const STAGES: { stage: FulfillmentStage; label: string }[] = [
  { stage: "placed", label: "Order Placed" },
  { stage: "payment_verified", label: "Payment Verified" },
  { stage: "packed", label: "Packed" },
  { stage: "dispatched", label: "Dispatched" },
  { stage: "delivered", label: "Delivered & Invoiced" },
];

/**
 * Order Detail Drawer Component
 */
export function OrderDetailDrawer({
  order,
  orderReturns = [],
  onClose,
  onConvertToInvoice,
  onAdvanceFulfillment,
  onCancelOrder,
  onProcessReturn,
}: OrderDetailDrawerProps) {
  const [isPrintPreview, setIsPrintPreview] = useState(false);

  if (!order) return null;

  const isPending =
    order.status === "pending" ||
    order.status === "processing" ||
    order.status === "packed" ||
    order.status === "dispatched";
  const isCompleted = order.status === "completed";
  const isCancelled = order.status === "cancelled";
  const isReturned = order.status === "returned";

  const returnedQtyByProduct = new Map<string, number>();
  for (const r of orderReturns) {
    for (const it of r.items || []) {
      returnedQtyByProduct.set(
        it.productId,
        (returnedQtyByProduct.get(it.productId) || 0) + (it.quantity || 0)
      );
    }
  }
  const hasReturnableItems = order.items.some(
    (item) => item.quantity - (returnedQtyByProduct.get(item.productId) || 0) > 0
  );

  // Determine the next fulfillment stage
  const getNextStage = (): FulfillmentStage | null => {
    if (order.status === "cancelled" || order.status === "completed" || order.status === "returned") {
      return null;
    }
    const currentCompletedIndex = STAGES.findLastIndex((s) => {
      const step = order.trackingSteps.find((ts) => ts.stage === s.stage);
      return step?.completed;
    });

    if (currentCompletedIndex < STAGES.length - 1) {
      return STAGES[currentCompletedIndex + 1].stage;
    }
    return null;
  };

  const nextStage = getNextStage();

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-2xl bg-white shadow-2xl flex flex-col border-l border-slate-200">
          {/* --- Drawer Header --- */}
          <div className="p-5 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-mono font-bold text-slate-900">
                  {order.orderNumber}
                </h2>
                {order.invoiceNumber && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-mono font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                    <Receipt className="w-3.5 h-3.5" />
                    {order.invoiceNumber}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Created on{" "}
                {new Date(order.createdAt).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handlePrint}
                className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-200/60 rounded-lg transition-colors"
                title="Print Invoice / Packing Slip"
              >
                <Printer className="w-5 h-5" />
              </button>
              <button
                onClick={onClose}
                className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-lg transition-colors"
                aria-label="Close drawer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* --- Action Callout Bar --- */}
          <div className="px-5 py-3 bg-white border-b border-slate-100 flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                Quick Actions:
              </span>
              {/* Convert Order to Invoice CTA */}
              {isPending && (
                <button
                  onClick={() => onConvertToInvoice(order.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-xs transition-colors"
                >
                  <FileCheck className="w-4 h-4" />
                  Convert to Invoice
                </button>
              )}

              {/* Advance Tracking Step */}
              {nextStage && (
                <button
                  onClick={() => onAdvanceFulfillment(order.id, nextStage)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-xs font-bold shadow-xs transition-colors"
                >
                  <ArrowRight className="w-4 h-4" />
                  Mark as {STAGES.find((s) => s.stage === nextStage)?.label}
                </button>
              )}

              {/* Return Products */}
              {isCompleted && (
                <button
                  onClick={() => onProcessReturn(order)}
                  disabled={!hasReturnableItems}
                  title={
                    hasReturnableItems
                      ? "Return Products"
                      : "All items have already been returned"
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-purple-50 hover:bg-purple-100 disabled:opacity-50 disabled:cursor-not-allowed text-purple-700 border border-purple-200 rounded-lg text-xs font-bold transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Return Products
                </button>
              )}
            </div>

            {/* Cancel Button */}
            {isPending && (
              <button
                onClick={() => onCancelOrder(order)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
              >
                <Ban className="w-3.5 h-3.5" />
                Cancel Order
              </button>
            )}
          </div>

          {/* --- Drawer Content Scrollable Area --- */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {/* ALERT: Stock Reversal Alert for Cancelled Orders */}
            {isCancelled && (
              <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl space-y-2">
                <div className="flex items-center gap-2 text-rose-800 font-bold text-sm">
                  <Ban className="w-4 h-4 text-rose-600" />
                  Order Cancelled
                </div>
                <p className="text-xs text-rose-700">
                  {order.cancellationReason || "Order was cancelled prior to delivery completion."}
                </p>
                {order.stockReversed && (
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    Automated Stock Reversal: {order.items.reduce((acc, i) => acc + i.quantity, 0)} reserved units returned to available inventory ledger.
                  </div>
                )}
              </div>
            )}

            {/* ALERT: Converted to Invoice Banner */}
            {order.invoiceNumber && (
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-1.5 text-emerald-800 font-bold text-sm">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    Official Tax Invoice Issued
                  </div>
                  <p className="text-xs text-emerald-700 font-mono mt-0.5">
                    Invoice #{order.invoiceNumber} • Converted on{" "}
                    {order.invoiceConvertedAt
                      ? new Date(order.invoiceConvertedAt).toLocaleDateString()
                      : "Completed"}
                  </p>
                </div>
                <span className="text-xs font-bold text-emerald-800 bg-white/80 px-2.5 py-1 rounded border border-emerald-300">
                  PAID & SETTLED
                </span>
              </div>
            )}

            {/* --- SECTION 1: Visual Fulfillment Stepper --- */}
            <div className="p-4 bg-slate-50/70 border border-slate-200/90 rounded-xl space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  <Truck className="w-3.5 h-3.5 text-orange-500" />
                  Order Fulfillment Lifecycle
                </h3>
                <span className="text-[11px] font-medium text-slate-500">
                  Method: {order.shippingMethod.replace("_", " ")}
                </span>
              </div>

              {/* Stepper Timeline */}
              <div className="relative pl-6 space-y-4 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                {order.trackingSteps.map((step, idx) => {
                  return (
                    <div key={idx} className="relative flex items-start gap-3">
                      {/* Step Circle */}
                      <div
                        className={cn(
                          "absolute -left-6 flex items-center justify-center w-5 h-5 rounded-full text-[10px] font-bold border-2 transition-all",
                          step.completed
                            ? "bg-emerald-600 border-emerald-600 text-white"
                            : step.current
                            ? "bg-orange-500 border-orange-500 text-white animate-pulse"
                            : "bg-white border-slate-300 text-slate-400"
                        )}
                      >
                        {step.completed ? <Check className="w-3 h-3 stroke-[3]" /> : idx + 1}
                      </div>

                      {/* Step Details */}
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <span
                            className={cn(
                              "text-xs font-bold",
                              step.completed
                                ? "text-slate-900"
                                : step.current
                                ? "text-orange-600"
                                : "text-slate-400"
                            )}
                          >
                            {step.label}
                          </span>
                          {step.timestamp && (
                            <span className="text-[10px] text-slate-400 font-mono">
                              {step.timestamp}
                            </span>
                          )}
                        </div>
                        {step.note && (
                          <p className="text-[11px] text-slate-500 mt-0.5">{step.note}</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* --- SECTION 2: Customer & Shipping Summary --- */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 bg-slate-50/70 border border-slate-200/80 rounded-xl text-xs">
              {/* Customer Column */}
              <div className="space-y-1">
                <span className="font-bold text-slate-700 uppercase tracking-wider block text-[10px] text-slate-400 mb-1">
                  Customer Profile
                </span>
                <p className="font-bold text-slate-900 text-sm">{order.customer.name}</p>
                {order.customer.company && (
                  <p className="text-indigo-600 font-medium flex items-center gap-1">
                    <Building className="w-3 h-3" />
                    {order.customer.company}
                  </p>
                )}
                <p className="text-slate-600">{order.customer.phone}</p>
                <p className="text-slate-500">{order.customer.email}</p>
              </div>

              {/* Shipping Column */}
              <div className="space-y-1">
                <span className="font-bold text-slate-700 uppercase tracking-wider block text-[10px] text-slate-400 mb-1">
                  Delivery Destination
                </span>
                <div className="flex items-start gap-1 text-slate-700">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                  <span>{order.shippingAddress || "Storefront Counter Pickup"}</span>
                </div>
                {order.deliveryDate && (
                  <p className="text-slate-600 flex items-center gap-1 mt-1 font-medium">
                    <Clock className="w-3 h-3 text-orange-500" />
                    Scheduled:{" "}
                    {new Date(order.deliveryDate).toLocaleDateString("en-US", {
                      weekday: "short",
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </p>
                )}
              </div>
            </div>

            {/* --- SECTION 3: Order Line Items Table --- */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Order Line Items
                </h3>
                <span className="text-xs text-slate-500">
                  {order.items.length} {order.items.length === 1 ? "line item" : "line items"}
                </span>
              </div>

              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-3">Item Details</th>
                      <th className="py-2.5 px-3 text-right">Price</th>
                      <th className="py-2.5 px-3 text-center">Qty</th>
                      <th className="py-2.5 px-3 text-right">Tax</th>
                      <th className="py-2.5 px-3 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {order.items.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/50">
                        <td className="py-2.5 px-3">
                          <div className="font-semibold text-slate-900">{item.name}</div>
                          <div className="text-[10px] text-slate-400 font-mono flex items-center gap-1.5">
                            <span>{item.sku}</span>
                            {item.stockStatus === "reserved" && (
                              <span className="px-1.5 py-0.2 bg-amber-50 text-amber-700 border border-amber-200 rounded font-sans">
                                Reserved Stock
                              </span>
                            )}
                            {item.stockStatus === "restocked" && (
                              <span className="px-1.5 py-0.2 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded font-sans">
                                Restocked
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-right font-medium text-slate-700">
                          {formatCurrency(item.unitPrice)}
                        </td>
                        <td className="py-2.5 px-3 text-center font-bold text-slate-800">
                          {item.quantity}
                        </td>
                        <td className="py-2.5 px-3 text-right text-slate-500">
                          {formatCurrency(item.taxAmount, true)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-slate-900">
                          {formatCurrency(item.total, true)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* --- SECTION 4B: Returned Bills & Credit Notes --- */}
            {orderReturns.length > 0 && (
              <div className="p-4 bg-purple-50/60 rounded-xl border border-purple-200 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-purple-900 uppercase tracking-wider flex items-center gap-1.5">
                    <RotateCcw className="w-3.5 h-3.5 text-purple-600" />
                    <span>Returned Bills ({orderReturns.length})</span>
                  </h3>
                </div>
                <div className="space-y-2">
                  {orderReturns.map((ret) => (
                    <div
                      key={ret.id}
                      className="p-3 bg-white rounded-lg border border-purple-200/80 flex items-start justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-slate-900">
                            {ret.returnNumber}
                          </span>
                          <span className="text-[10px] text-slate-500">
                            {ret.returnDate}
                          </span>
                          <span className="font-mono font-bold text-purple-700">
                            {formatCurrency(ret.grandTotal, true)}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-700">
                          {(ret.items || [])
                            .map((it) => `${it.productName} × ${it.quantity}`)
                            .join(", ")}
                        </div>
                        {ret.explanation && (
                          <div className="text-[11px] text-slate-500 italic">
                            Reason: {ret.explanation}
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => generateReturnBillPdf(ret)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-[11px] font-semibold shrink-0"
                      >
                        <Download className="w-3 h-3" />
                        <span>PDF</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* --- SECTION 4: Financial Ledger Breakdown --- */}
            <div className="p-4 bg-slate-50/80 rounded-xl border border-slate-200 space-y-2 text-xs">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Settlement & Balances
              </h3>
              <div className="flex justify-between text-slate-600">
                <span>Subtotal Net:</span>
                <span className="font-medium">{formatCurrency(order.subtotal, true)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Total Tax:</span>
                <span className="font-medium">{formatCurrency(order.taxTotal, true)}</span>
              </div>
              {order.shippingFee > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>Shipping & Delivery Fee:</span>
                  <span className="font-medium">{formatCurrency(order.shippingFee, true)}</span>
                </div>
              )}
              {order.discountTotal > 0 && (
                <div className="flex justify-between text-emerald-600">
                  <span>Applied Discount:</span>
                  <span className="font-medium">-{formatCurrency(order.discountTotal, true)}</span>
                </div>
              )}
              <div className="border-t border-slate-200 pt-2 flex justify-between text-sm font-bold text-slate-900">
                <span>Grand Total:</span>
                <span className="text-base text-orange-600">
                  {formatCurrency(order.totalAmount, true)}
                </span>
              </div>
              <div className="flex justify-between text-xs text-amber-700 bg-amber-50 p-2 rounded-lg font-medium">
                <span>Advance Deposit Paid ({order.paymentMethod.replace("_", " ")}):</span>
                <span>{formatCurrency(order.depositAmount, true)}</span>
              </div>
              <div className="flex justify-between text-xs font-bold text-slate-800 bg-slate-100 p-2 rounded-lg">
                <span>Remaining Balance Due:</span>
                <span className={order.balanceDue > 0 ? "text-rose-600" : "text-emerald-600"}>
                  {formatCurrency(order.balanceDue, true)}
                </span>
              </div>
            </div>

            {/* Notes Section */}
            {order.notes && (
              <div className="p-3 bg-white border border-slate-200 rounded-xl text-xs text-slate-600">
                <span className="font-bold text-slate-700 block mb-0.5">Order Notes:</span>
                <p>{order.notes}</p>
              </div>
            )}
          </div>

          {/* Drawer Footer */}
          <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-100 shadow-xs transition-colors"
            >
              <Printer className="w-4 h-4 text-slate-500" />
              Print Invoice / Slip
            </button>
            <button
              onClick={onClose}
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold shadow-xs transition-colors"
            >
              Close Drawer
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
