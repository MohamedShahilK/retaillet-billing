/**
 * @fileoverview Sales Return & Refund Processing Modal
 * @module components/sales/SalesReturnModal
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI Standards v1.2.0 (STANDARDS.md)
 * - Sales Returns Management: Item selection, return reason, restocking condition (Resellable vs Damaged),
 *   automated refund calculation, and settlement method.
 * - Handles restocking to active inventory ledger vs quarantine for RMA.
 *
 * @author Senior Development Team
 */

"use client";

import React, { useState, useMemo } from "react";
import {
  X,
  RotateCcw,
  AlertCircle,
  CheckCircle2,
  DollarSign,
  ShieldAlert,
  ShieldCheck,
  Package,
  Layers,
  Percent,
} from "lucide-react";
import {
  Order,
  SalesReturn,
  SalesReturnItem,
  ReturnReason,
  RestockingCondition,
  RefundMethod,
} from "@/types/sales-management";
import type { ReturnRecord } from "@/lib/services/returnService";
import { formatCurrency, cn } from "@/lib/utils";

export interface SalesReturnModalProps {
  /** The completed order for which returns are being processed */
  order: Order | null;
  /** Existing return bills already processed for this order */
  existingReturns?: ReturnRecord[];
  /** Whether modal is open */
  isOpen: boolean;
  /** Callback to close modal */
  onClose: () => void;
  /** Callback on return processed */
  onReturnProcessed: (salesReturn: SalesReturn) => void;
}

interface ReturnSelectionItem {
  orderItemId: string;
  productId: string;
  name: string;
  sku: string;
  originalQty: number;
  unitPrice: number;
  isSelected: boolean;
  returnedQty: number;
  reason: ReturnReason;
  condition: RestockingCondition;
  notes: string;
}

/**
 * Sales Return Modal Component
 */
export function SalesReturnModal({
  order,
  existingReturns = [],
  isOpen,
  onClose,
  onReturnProcessed,
}: SalesReturnModalProps) {
  const returnedQtyByProduct = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of existingReturns) {
      for (const it of r.items || []) {
        map.set(it.productId, (map.get(it.productId) || 0) + (it.quantity || 0));
      }
    }
    return map;
  }, [existingReturns]);

  const alreadyReturnedSummary = useMemo(() => {
    if (!order) return [];
    return order.items
      .map((i) => ({
        productId: i.productId,
        name: i.name,
        returned: returnedQtyByProduct.get(i.productId) || 0,
      }))
      .filter((x) => x.returned > 0);
  }, [order, returnedQtyByProduct]);

  // Initialize only remaining unreturned items from order items
  const [items, setItems] = useState<ReturnSelectionItem[]>([]);

  const [refundMethod, setRefundMethod] = useState<RefundMethod>("original_payment");
  const [restockingFeePercent, setRestockingFeePercent] = useState<number>(0);
  const [returnNotes, setReturnNotes] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Sync state when order or existingReturns changes
  React.useEffect(() => {
    if (order) {
      setItems(
        order.items
          .map((i) => {
            const already = returnedQtyByProduct.get(i.productId) || 0;
            const remaining = Math.max(0, i.quantity - already);
            return {
              orderItemId: i.id,
              productId: i.productId,
              name: i.name,
              sku: i.sku,
              originalQty: remaining,
              unitPrice: i.unitPrice,
              isSelected: false,
              returnedQty: 1,
              reason: "customer_regret" as ReturnReason,
              condition: "resellable" as RestockingCondition,
              notes: "",
            };
          })
          .filter((item) => item.originalQty > 0)
      );
    } else {
      setItems([]);
    }
  }, [order, returnedQtyByProduct]);

  // Financial Refund Calculations
  const refundTotals = useMemo(() => {
    let grossRefund = 0;
    let resellableCount = 0;
    let damagedCount = 0;

    items.forEach((item) => {
      if (item.isSelected && item.returnedQty > 0) {
        grossRefund += item.unitPrice * item.returnedQty;
        if (item.condition === "resellable") {
          resellableCount += item.returnedQty;
        } else {
          damagedCount += item.returnedQty;
        }
      }
    });

    const restockingFee = (grossRefund * restockingFeePercent) / 100;
    const netRefund = Math.max(0, grossRefund - restockingFee);

    return {
      grossRefund,
      restockingFee,
      netRefund,
      resellableCount,
      damagedCount,
    };
  }, [items, restockingFeePercent]);

  if (!isOpen || !order) return null;

  // Toggle selection handler
  const handleToggleSelect = (orderItemId: string) => {
    setItems((prev) =>
      prev.map((i) =>
        i.orderItemId === orderItemId ? { ...i, isSelected: !i.isSelected } : i
      )
    );
  };

  // Change quantity handler
  const handleQtyChange = (orderItemId: string, qty: number) => {
    setItems((prev) =>
      prev.map((i) => {
        if (i.orderItemId === orderItemId) {
          const clamped = Math.max(1, Math.min(i.originalQty, qty));
          return { ...i, returnedQty: clamped };
        }
        return i;
      })
    );
  };

  // Change reason
  const handleReasonChange = (orderItemId: string, reason: ReturnReason) => {
    setItems((prev) =>
      prev.map((i) => (i.orderItemId === orderItemId ? { ...i, reason } : i))
    );
  };

  // Change condition
  const handleConditionChange = (
    orderItemId: string,
    condition: RestockingCondition
  ) => {
    setItems((prev) =>
      prev.map((i) => (i.orderItemId === orderItemId ? { ...i, condition } : i))
    );
  };

  // Submit Handler
  const handleSubmitReturn = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const selectedItems = items.filter((i) => i.isSelected && i.returnedQty > 0);
    if (selectedItems.length === 0) {
      setErrorMessage("Please select at least one item to return.");
      return;
    }

    const randomSuffix = Math.floor(100 + Math.random() * 900);
    const returnNumber = `RET-2026-0${randomSuffix}`;
    const nowIso = new Date().toISOString();

    const returnItems: SalesReturnItem[] = selectedItems.map((si) => ({
      orderItemId: si.orderItemId,
      productId: si.productId,
      name: si.name,
      sku: si.sku,
      quantityReturned: si.returnedQty,
      unitPrice: si.unitPrice,
      refundAmount: si.unitPrice * si.returnedQty,
      condition: si.condition,
      reason: si.reason,
      notes: si.notes.trim() || undefined,
    }));

    const salesReturn: SalesReturn = {
      id: `ret-${randomSuffix}`,
      returnNumber,
      orderId: order.id,
      orderNumber: order.orderNumber,
      customer: order.customer,
      returnDate: nowIso,
      items: returnItems,
      totalRefundAmount: refundTotals.grossRefund,
      restockingFee: refundTotals.restockingFee,
      netRefundAmount: refundTotals.netRefund,
      refundMethod,
      status: "processed",
      restockedToInventory: refundTotals.resellableCount > 0,
      notes: returnNotes.trim() || undefined,
      createdAt: nowIso,
    };

    onReturnProcessed(salesReturn);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-3xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-8 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50/70">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-purple-600 text-white shadow-sm shadow-purple-600/20">
              <RotateCcw className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Return Products & Refund</h2>
              <p className="text-xs text-slate-500">
                Order <span className="font-mono font-semibold">{order.orderNumber}</span> • Customer:{" "}
                <span className="font-semibold text-slate-700">{order.customer.name}</span>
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

        {/* Body */}
        <form onSubmit={handleSubmitReturn} className="flex-1 overflow-y-auto p-6 space-y-6">
          {errorMessage && (
            <div className="flex items-center gap-2 p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-sm">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {alreadyReturnedSummary.length > 0 && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs space-y-1">
              <p className="font-bold text-amber-800">Already Returned Items:</p>
              <div className="flex flex-wrap gap-2">
                {alreadyReturnedSummary.map((ar) => (
                  <span
                    key={ar.productId}
                    className="px-2 py-0.5 rounded-md bg-white border border-amber-200 text-amber-800 font-medium"
                  >
                    {ar.name} ({ar.returned} returned)
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* ITEM SELECTION & CONDITION */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Select Items to Return
              </label>
              <span className="text-xs text-slate-500">
                Check items and assign restocking conditions
              </span>
            </div>

            {items.length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-500 text-center">
                All items from this order have already been returned.
              </div>
            ) : (
            <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100">
              {items.map((item) => (
                <div
                  key={item.orderItemId}
                  className={cn(
                    "p-4 transition-colors space-y-3",
                    item.isSelected ? "bg-purple-50/30" : "bg-white hover:bg-slate-50/60"
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        checked={item.isSelected}
                        onChange={() => handleToggleSelect(item.orderItemId)}
                        className="mt-1 h-4 w-4 text-purple-600 rounded border-slate-300 focus:ring-purple-500"
                      />
                      <div>
                        <p className="font-bold text-slate-900 text-sm">{item.name}</p>
                        <p className="text-xs text-slate-400 font-mono">
                          {item.sku} • Purchased: {item.originalQty} @ {formatCurrency(item.unitPrice)}
                        </p>
                      </div>
                    </div>

                    {item.isSelected && (
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-medium text-slate-500">Return Qty:</span>
                        <div className="inline-flex items-center border border-slate-200 rounded-lg overflow-hidden bg-white">
                          <button
                            type="button"
                            onClick={() => handleQtyChange(item.orderItemId, item.returnedQty - 1)}
                            className="px-2 py-0.5 text-slate-600 hover:bg-slate-100 font-bold"
                          >
                            -
                          </button>
                          <span className="px-2.5 py-0.5 text-xs font-bold text-slate-800">
                            {item.returnedQty}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleQtyChange(item.orderItemId, item.returnedQty + 1)}
                            className="px-2 py-0.5 text-slate-600 hover:bg-slate-100 font-bold"
                          >
                            +
                          </button>
                        </div>
                        <span className="text-xs font-bold text-slate-900 min-w-[70px] text-right">
                          {formatCurrency(item.unitPrice * item.returnedQty, true)}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Return Reasons & Restocking Grading */}
                  {item.isSelected && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pl-7 pt-2 border-t border-purple-100/60 text-xs">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Return Reason
                        </label>
                        <select
                          value={item.reason}
                          onChange={(e) =>
                            handleReasonChange(item.orderItemId, e.target.value as ReturnReason)
                          }
                          className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                        >
                          <option value="customer_regret">Customer Regret / Changed Mind</option>
                          <option value="defective">Defective / Damaged Out-of-Box</option>
                          <option value="wrong_item">Wrong Item Shipped / Billed</option>
                          <option value="transit_damage">Damaged in Transit</option>
                          <option value="expired">Expired / Past Freshness</option>
                          <option value="size_fit_issue">Size / Fit Specification Issue</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Restocking Condition & Inventory Action
                        </label>
                        <select
                          value={item.condition}
                          onChange={(e) =>
                            handleConditionChange(
                              item.orderItemId,
                              e.target.value as RestockingCondition
                            )
                          }
                          className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium"
                        >
                          <option value="resellable">
                            Resellable (Restore to Active Inventory)
                          </option>
                          <option value="damaged">
                            Damaged (Divert to Quarantine / RMA Triage)
                          </option>
                          <option value="refurbish">Refurbish (Repackaging / Service)</option>
                        </select>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
            )}
          </div>

          {/* REFUND METHOD & FEES */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 bg-slate-50/80 rounded-xl border border-slate-200">
            <div className="space-y-3">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
                Refund Method
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    "original_payment",
                    "store_credit",
                    "cash",
                    "bank_transfer",
                  ] as RefundMethod[]
                ).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setRefundMethod(m)}
                    className={cn(
                      "px-2.5 py-2 rounded-lg border text-xs font-semibold capitalize transition-all",
                      refundMethod === m
                        ? "bg-purple-600 text-white border-purple-600 shadow-xs"
                        : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100"
                    )}
                  >
                    {m.replace("_", " ")}
                  </button>
                ))}
              </div>

              <div>
                <label className="text-[11px] font-medium text-slate-500 block mb-1">
                  Restocking Fee Deduction (%)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={restockingFeePercent}
                    onChange={(e) => setRestockingFeePercent(parseFloat(e.target.value) || 0)}
                    className="w-20 px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-800"
                  />
                  <span className="text-xs text-slate-500">% deduction</span>
                </div>
              </div>
            </div>

            {/* Financial Summary */}
            <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between text-xs space-y-2">
              <h4 className="font-bold text-slate-800 uppercase tracking-wider">
                Refund Settlement Summary
              </h4>
              <div className="flex justify-between text-slate-600">
                <span>Items Gross Refund:</span>
                <span className="font-semibold">{formatCurrency(refundTotals.grossRefund, true)}</span>
              </div>
              {refundTotals.restockingFee > 0 && (
                <div className="flex justify-between text-rose-600">
                  <span>Restocking Fee Deduction:</span>
                  <span className="font-semibold">
                    -{formatCurrency(refundTotals.restockingFee, true)}
                  </span>
                </div>
              )}
              <div className="border-t border-slate-100 pt-2 flex justify-between text-sm font-bold text-slate-900">
                <span>Net Refund to Customer:</span>
                <span className="text-base text-purple-600">
                  {formatCurrency(refundTotals.netRefund, true)}
                </span>
              </div>

              {/* Restocking Summary Badges */}
              <div className="pt-2 flex flex-col gap-1 text-[11px]">
                {refundTotals.resellableCount > 0 && (
                  <span className="flex items-center gap-1 text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    {refundTotals.resellableCount} units will return to available inventory.
                  </span>
                )}
                {refundTotals.damagedCount > 0 && (
                  <span className="flex items-center gap-1 text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                    <ShieldAlert className="w-3.5 h-3.5" />
                    {refundTotals.damagedCount} units diverted to quarantine/damaged ledger.
                  </span>
                )}
              </div>
            </div>
          </div>
        </form>

        {/* Footer */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmitReturn}
            disabled={items.length === 0}
            className="px-5 py-2 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl text-xs font-bold shadow-sm shadow-purple-600/20 transition-all flex items-center gap-1.5"
          >
            <CheckCircle2 className="w-4 h-4" />
            Issue Refund Voucher
          </button>
        </div>
      </div>
    </div>
  );
}
