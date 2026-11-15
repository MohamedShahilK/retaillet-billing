/**
 * @fileoverview Order Cancellation Workflow Modal with Automated Stock Reversal
 * @module components/sales/CancelOrderModal
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI Standards v1.2.0 (STANDARDS.md)
 * - Order Cancellation Workflow: Reverses reserved stock back into available inventory ledger automatically.
 * - Captures cancellation justification and tracks deposit refund status.
 *
 * @author Senior Development Team
 */

"use client";

import React, { useState } from "react";
import {
  X,
  Ban,
  ShieldCheck,
  AlertCircle,
  Package,
  RotateCcw,
  CheckCircle2,
} from "lucide-react";
import { Order } from "@/types/sales-management";
import { formatCurrency } from "@/lib/utils";

export interface CancelOrderModalProps {
  /** Target order to cancel */
  order: Order | null;
  /** Whether modal is visible */
  isOpen: boolean;
  /** Close callback */
  onClose: () => void;
  /** Cancellation confirmation callback */
  onConfirmCancel: (
    orderId: string,
    reason: string,
    refundDeposit: boolean
  ) => void;
}

/**
 * Cancel Order Modal Component
 */
export function CancelOrderModal({
  order,
  isOpen,
  onClose,
  onConfirmCancel,
}: CancelOrderModalProps) {
  const [reasonCategory, setReasonCategory] = useState("customer_requested");
  const [customReason, setCustomReason] = useState("");
  const [refundDeposit, setRefundDeposit] = useState(true);

  if (!isOpen || !order) return null;

  const totalReservedUnits = order.items.reduce((acc, i) => acc + i.quantity, 0);

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    const finalReason =
      reasonCategory === "other"
        ? customReason.trim() || "Order cancelled by administrator"
        : `${reasonCategory.replace("_", " ").toUpperCase()}: ${customReason.trim() || "No extra remarks"}`;

    onConfirmCancel(order.id, finalReason, refundDeposit);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-rose-50/70">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-rose-600 text-white shadow-sm shadow-rose-600/20">
              <Ban className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Cancel Order {order.orderNumber}
              </h2>
              <p className="text-xs text-slate-500">
                Customer: <span className="font-semibold text-slate-700">{order.customer.name}</span>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200/60 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleConfirm} className="p-6 space-y-4">
          {/* Automated Stock Reversal Notice */}
          <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl space-y-1.5">
            <div className="flex items-center gap-2 text-emerald-800 font-bold text-xs">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              Automated Stock Ledger Reversal
            </div>
            <p className="text-xs text-emerald-700 leading-relaxed">
              Upon cancellation, <span className="font-bold">{totalReservedUnits} reserved units</span> across{" "}
              {order.items.length} line items will be immediately returned to the active inventory ledger, replenishing available stock for other walk-in customers and orders.
            </p>
          </div>

          {/* Reserved Items Summary */}
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs space-y-1 max-h-32 overflow-y-auto">
            <span className="font-bold text-slate-700 block mb-1">Items Being Unreserved:</span>
            {order.items.map((item) => (
              <div key={item.id} className="flex justify-between text-slate-600">
                <span>{item.quantity}x {item.name} ({item.sku})</span>
                <span className="font-mono text-emerald-600 font-bold">+{item.quantity} to stock</span>
              </div>
            ))}
          </div>

          {/* Cancellation Reason */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
              Cancellation Reason
            </label>
            <select
              value={reasonCategory}
              onChange={(e) => setReasonCategory(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800"
            >
              <option value="customer_requested">Customer Requested Cancellation</option>
              <option value="lead_time_unacceptable">Lead Time / Delivery Date Unacceptable</option>
              <option value="customer_relocated">Customer Relocated / Address Invalid</option>
              <option value="payment_failed">Payment Authorization Failed</option>
              <option value="duplicate_order">Duplicate Booking / Order</option>
              <option value="other">Other Reason (Specify Below)</option>
            </select>

            <textarea
              placeholder="Additional remarks or notes..."
              value={customReason}
              onChange={(e) => setCustomReason(e.target.value)}
              rows={2}
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
            />
          </div>

          {/* Deposit Refund Option */}
          {order.depositAmount > 0 && (
            <div className="flex items-center gap-2 p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800">
              <input
                type="checkbox"
                id="refundDeposit"
                checked={refundDeposit}
                onChange={(e) => setRefundDeposit(e.target.checked)}
                className="h-4 w-4 text-amber-600 rounded border-amber-300"
              />
              <label htmlFor="refundDeposit" className="font-medium cursor-pointer">
                Issue full deposit refund of <span className="font-bold">{formatCurrency(order.depositAmount, true)}</span> back to customer {order.paymentMethod.replace("_", " ")}.
              </label>
            </div>
          )}

          {/* Footer */}
          <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
            >
              Keep Order
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-sm shadow-rose-600/20 transition-all flex items-center gap-1.5"
            >
              <Ban className="w-4 h-4" />
              Confirm Cancellation
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
