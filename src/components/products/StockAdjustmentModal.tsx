/**
 * @fileoverview Quick Stock Adjustment Modal
 * @module components/products/StockAdjustmentModal
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI Standards v1.2.0 (STANDARDS.md)
 * - Enables fast on-the-fly stock increases, write-offs, or inventory count audits
 * - Provides immediate visual feedback of before and after stock levels
 *
 * @author Senior Development Team
 */

"use client";

import React, { useState, useEffect } from "react";
import {
  X,
  Package,
  PlusCircle,
  MinusCircle,
  RotateCcw,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";
import { Product, StockAdjustmentData } from "@/types/product-management";
import { cn } from "@/lib/utils";

export interface StockAdjustmentModalProps {
  /** Target product being adjusted */
  product: Product | null;
  /** Whether modal is visible */
  isOpen: boolean;
  /** Callback to close modal */
  onClose: () => void;
  /** Callback when adjustment is committed */
  onConfirmAdjustment: (data: StockAdjustmentData) => void;
}

/**
 * Quick Stock Adjustment Dialog
 */
export function StockAdjustmentModal({
  product,
  isOpen,
  onClose,
  onConfirmAdjustment,
}: StockAdjustmentModalProps) {
  const [adjustmentType, setAdjustmentType] = useState<"add" | "reduce" | "set">("add");
  const [quantity, setQuantity] = useState<number>(1);
  const [reason, setReason] = useState<string>("Restock from Vendor");
  const [notes, setNotes] = useState<string>("");

  useEffect(() => {
    if (product) {
      setQuantity(1);
      setAdjustmentType("add");
      setReason("Restock from Vendor");
      setNotes("");
    }
  }, [product, isOpen]);

  if (!isOpen || !product) return null;

  // Compute projected stock
  const currentStock = product.currentStock;
  let newStock = currentStock;
  if (adjustmentType === "add") {
    newStock = currentStock + (quantity || 0);
  } else if (adjustmentType === "reduce") {
    newStock = Math.max(0, currentStock - (quantity || 0));
  } else if (adjustmentType === "set") {
    newStock = Math.max(0, quantity || 0);
  }

  const isLowProjected = newStock <= product.minStock && newStock > 0;
  const isOutOfStockProjected = newStock <= 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (quantity < 0 || (adjustmentType !== "set" && quantity === 0)) return;

    onConfirmAdjustment({
      productId: product.id,
      adjustmentType,
      quantity,
      reason,
      notes,
    });
    onClose();
  };

  const REASONS_BY_TYPE = {
    add: [
      "Restock from Vendor",
      "Customer Return / Restock",
      "Transfer In from Other Branch",
      "Found Unrecorded Stock",
    ],
    reduce: [
      "Damaged in Transit / Storage",
      "Expired Shelf Life",
      "Store Demo / Sample",
      "Theft / Unaccounted Shrinkage",
      "Transfer Out to Other Branch",
    ],
    set: [
      "Physical Inventory Count Audit",
      "Cycle Count Reconciliation",
      "Initial Opening Stock Setup",
    ],
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-orange-50 text-orange-600 rounded-xl border border-orange-200">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Adjust Inventory Stock
              </h3>
              <p className="text-xs text-slate-500 font-mono">
                {product.name} ({product.sku})
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Adjustment Mode Selector */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2">
              Adjustment Type
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => {
                  setAdjustmentType("add");
                  setReason(REASONS_BY_TYPE.add[0]);
                }}
                className={cn(
                  "flex flex-col items-center gap-1.5 p-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer",
                  adjustmentType === "add"
                    ? "bg-emerald-50 border-emerald-300 text-emerald-800 shadow-2xs ring-1 ring-emerald-400"
                    : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                )}
              >
                <PlusCircle className="w-4 h-4 text-emerald-600" />
                <span>Add Stock</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setAdjustmentType("reduce");
                  setReason(REASONS_BY_TYPE.reduce[0]);
                }}
                className={cn(
                  "flex flex-col items-center gap-1.5 p-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer",
                  adjustmentType === "reduce"
                    ? "bg-rose-50 border-rose-300 text-rose-800 shadow-2xs ring-1 ring-rose-400"
                    : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                )}
              >
                <MinusCircle className="w-4 h-4 text-rose-600" />
                <span>Reduce Stock</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setAdjustmentType("set");
                  setReason(REASONS_BY_TYPE.set[0]);
                }}
                className={cn(
                  "flex flex-col items-center gap-1.5 p-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer",
                  adjustmentType === "set"
                    ? "bg-blue-50 border-blue-300 text-blue-800 shadow-2xs ring-1 ring-blue-400"
                    : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                )}
              >
                <RotateCcw className="w-4 h-4 text-blue-600" />
                <span>Set Exact</span>
              </button>
            </div>
          </div>

          {/* Stock Preview Calculation Card */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/90 grid grid-cols-3 gap-3 text-center">
            <div>
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                Current
              </span>
              <span className="text-lg font-bold text-slate-700">
                {currentStock}{" "}
                <span className="text-xs font-normal text-slate-500">
                  {product.unit.shortCode}
                </span>
              </span>
            </div>

            <div className="border-x border-slate-200 px-2">
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                Adjustment
              </span>
              <span
                className={cn(
                  "text-lg font-bold",
                  adjustmentType === "add" && "text-emerald-600",
                  adjustmentType === "reduce" && "text-rose-600",
                  adjustmentType === "set" && "text-blue-600"
                )}
              >
                {adjustmentType === "add" ? `+${quantity}` : ""}
                {adjustmentType === "reduce" ? `-${quantity}` : ""}
                {adjustmentType === "set" ? `→ ${quantity}` : ""}{" "}
                <span className="text-xs font-normal">
                  {product.unit.shortCode}
                </span>
              </span>
            </div>

            <div>
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                New Projected
              </span>
              <div className="flex items-center justify-center gap-1">
                <span
                  className={cn(
                    "text-lg font-extrabold",
                    isOutOfStockProjected
                      ? "text-rose-600"
                      : isLowProjected
                      ? "text-amber-600"
                      : "text-emerald-600"
                  )}
                >
                  {newStock}
                </span>
                <span className="text-xs font-normal text-slate-500">
                  {product.unit.shortCode}
                </span>
              </div>
            </div>
          </div>

          {/* Warning Banner if low stock */}
          {isOutOfStockProjected && (
            <div className="flex items-center gap-2 p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-medium">
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>
                Warning: This adjustment will result in <strong>0 stock</strong> (Out of stock).
              </span>
            </div>
          )}

          {isLowProjected && (
            <div className="flex items-center gap-2 p-3 bg-amber-50 border border-amber-200 text-amber-700 rounded-xl text-xs font-medium">
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
              <span>
                Stock is at or below the minimum threshold ({product.minStock} {product.unit.shortCode}).
              </span>
            </div>
          )}

          {/* Quantity Input */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              {adjustmentType === "set" ? "New Total Count" : "Quantity to Adjust"}
              <span className="text-rose-500 ml-1">*</span>
            </label>
            <input
              type="number"
              min={adjustmentType === "set" ? "0" : "1"}
              step={product.unit.allowDecimals ? "0.01" : "1"}
              value={quantity}
              onChange={(e) => setQuantity(Number(e.target.value))}
              required
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 font-semibold"
            />
          </div>

          {/* Reason Select */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Reason for Adjustment
            </label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full px-3.5 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 text-slate-700"
            >
              {REASONS_BY_TYPE[adjustmentType].map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Additional Notes (Optional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. PO #9842 verified by auditor, storage rack B-4"
              className="w-full px-3.5 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 text-slate-700 placeholder:text-slate-400 resize-none"
            />
          </div>

          {/* Footer Buttons */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Apply Adjustment</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
