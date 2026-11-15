/**
 * @fileoverview Out-of-Stock & Critical Inventory Depletion Comprehensive Report Modal
 * @module components/inventory/OutOfStockReportModal
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI Standards v1.2.0 (STANDARDS.md)
 * - Identifies zero-stock and critical threshold items
 * - Multi-item batch purchase order requisition generator
 * - Printable and exportable audit manifest
 *
 * @author Senior Inventory & Stock Ledger Engineer
 */

"use client";

import React, { useState, useEffect } from "react";
import {
  X,
  AlertOctagon,
  CheckSquare,
  Square,
  ShoppingCart,
  Printer,
  Download,
  Building,
  CheckCircle2,
  Clock,
  Layers,
} from "lucide-react";
import { LowStockItem } from "@/types/inventory-management";
import { formatCurrency, cn } from "@/lib/utils";

export interface OutOfStockReportModalProps {
  /** Items list that are out of stock or critical */
  criticalItems: LowStockItem[];
  /** Whether the modal is open */
  isOpen: boolean;
  /** Modal close callback */
  onClose: () => void;
  /** Batch requisition generation callback */
  onGenerateBatchRequisition: (selectedItems: LowStockItem[]) => void;
}

export function OutOfStockReportModal({
  criticalItems,
  isOpen,
  onClose,
  onGenerateBatchRequisition,
}: OutOfStockReportModalProps) {
  // Checkbox state for batch requisition selection
  const [selectedProductIds, setSelectedProductIds] = useState<
    Record<string, boolean>
  >({});
  const [isSuccessDispatched, setIsSuccessDispatched] = useState(false);

  // Initialize all items as selected by default
  useEffect(() => {
    if (isOpen) {
      const initialMap: Record<string, boolean> = {};
      criticalItems.forEach((item) => {
        initialMap[item.productId] = true;
      });
      setSelectedProductIds(initialMap);
      setIsSuccessDispatched(false);
    }
  }, [isOpen, criticalItems]);

  // Escape key handler
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const toggleSelectAll = () => {
    const allSelected = criticalItems.every(
      (item) => selectedProductIds[item.productId]
    );
    const updated: Record<string, boolean> = {};
    criticalItems.forEach((item) => {
      updated[item.productId] = !allSelected;
    });
    setSelectedProductIds(updated);
  };

  const toggleItem = (productId: string) => {
    setSelectedProductIds((prev) => ({
      ...prev,
      [productId]: !prev[productId],
    }));
  };

  const selectedItems = criticalItems.filter(
    (item) => selectedProductIds[item.productId]
  );

  const totalReplenishmentCost = selectedItems.reduce(
    (sum, item) => sum + item.reorderQuantity * item.unitCost,
    0
  );

  const totalReplenishmentUnits = selectedItems.reduce(
    (sum, item) => sum + item.reorderQuantity,
    0
  );

  const handleDispatch = () => {
    if (selectedItems.length === 0) return;
    onGenerateBatchRequisition(selectedItems);
    setIsSuccessDispatched(true);
    setTimeout(() => {
      setIsSuccessDispatched(false);
      onClose();
    }, 2500);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto animate-in fade-in duration-200">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="min-h-full flex items-center justify-center p-4">
        <div className="relative w-full max-w-4xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden transform transition-all">
          {/* Header */}
          <div className="p-5 md:p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 flex items-center justify-center text-rose-600 shrink-0">
                <AlertOctagon className="w-5 h-5 stroke-[2.5]" />
              </div>
              <div>
                <h2 className="text-lg md:text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
                  Inventory Depletion & Stockout Manifest
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-rose-100 text-rose-800">
                    {criticalItems.length} Urgent Items
                  </span>
                </h2>
                <p className="text-xs text-slate-500">
                  Automated reorder assessment based on daily velocity & minimum threshold standards
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handlePrint}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
                title="Print report"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print</span>
              </button>
              <button
                onClick={onClose}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200/60 transition-colors cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Success Banner */}
          {isSuccessDispatched && (
            <div className="p-4 bg-emerald-50 border-b border-emerald-200 flex items-center gap-3 text-xs text-emerald-800">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <div>
                <span className="font-bold">
                  Batch Requisition Orders Dispatched Successfully!
                </span>
                <p className="text-emerald-700 mt-0.5">
                  Generated {selectedItems.length} purchase requisitions for a
                  total of {formatCurrency(totalReplenishmentCost)}.
                </p>
              </div>
            </div>
          )}

          {/* Quick Summary Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-100 border-b border-slate-100 bg-slate-50/40">
            <div className="p-4 text-xs space-y-0.5">
              <span className="text-slate-500">Selected for Reorder</span>
              <div className="text-lg font-extrabold text-slate-900">
                {selectedItems.length} of {criticalItems.length} items
              </div>
            </div>
            <div className="p-4 text-xs space-y-0.5">
              <span className="text-slate-500">Total Replenishment Units</span>
              <div className="text-lg font-extrabold text-slate-900">
                {totalReplenishmentUnits.toLocaleString()} units
              </div>
            </div>
            <div className="p-4 text-xs space-y-0.5">
              <span className="text-slate-500">Estimated Capital Outlay</span>
              <div className="text-lg font-extrabold text-orange-600">
                {formatCurrency(totalReplenishmentCost, true)}
              </div>
            </div>
          </div>

          {/* Table Container */}
          <div className="max-h-[380px] overflow-y-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky top-0 bg-slate-100 border-b border-slate-200 text-slate-600 uppercase font-bold text-[10px] tracking-wider z-10">
                <tr>
                  <th className="p-3 w-10 text-center">
                    <button
                      type="button"
                      onClick={toggleSelectAll}
                      className="cursor-pointer"
                      title="Select / Deselect All"
                    >
                      {criticalItems.length > 0 &&
                      criticalItems.every(
                        (i) => selectedProductIds[i.productId]
                      ) ? (
                        <CheckSquare className="w-4 h-4 text-orange-600" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-400" />
                      )}
                    </button>
                  </th>
                  <th className="p-3">Product / SKU</th>
                  <th className="p-3">Category</th>
                  <th className="p-3 text-right">On Hand</th>
                  <th className="p-3 text-right">Min Threshold</th>
                  <th className="p-3 text-center">Days Left</th>
                  <th className="p-3 text-right">Order Qty</th>
                  <th className="p-3 text-right">Est. Cost</th>
                  <th className="p-3">Primary Vendor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {criticalItems.map((item) => {
                  const isChecked = !!selectedProductIds[item.productId];
                  const itemCost = item.reorderQuantity * item.unitCost;

                  return (
                    <tr
                      key={item.id}
                      onClick={() => toggleItem(item.productId)}
                      className={cn(
                        "hover:bg-slate-50/80 transition-colors cursor-pointer",
                        isChecked ? "bg-orange-50/20" : ""
                      )}
                    >
                      <td className="p-3 text-center" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => toggleItem(item.productId)}
                          className="cursor-pointer"
                        >
                          {isChecked ? (
                            <CheckSquare className="w-4 h-4 text-orange-600" />
                          ) : (
                            <Square className="w-4 h-4 text-slate-300" />
                          )}
                        </button>
                      </td>
                      <td className="p-3">
                        <div className="font-bold text-slate-900">
                          {item.productName}
                        </div>
                        <div className="font-mono text-[11px] text-slate-400">
                          {item.sku}
                        </div>
                      </td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-medium">
                          {item.category}
                        </span>
                      </td>
                      <td className="p-3 text-right">
                        <span
                          className={cn(
                            "font-extrabold",
                            item.currentStock === 0
                              ? "text-rose-600"
                              : "text-amber-600"
                          )}
                        >
                          {item.currentStock} {item.unit}
                        </span>
                      </td>
                      <td className="p-3 text-right text-slate-500 font-medium">
                        {item.minThreshold} {item.unit}
                      </td>
                      <td className="p-3 text-center">
                        <span
                          className={cn(
                            "px-2 py-0.5 rounded-full text-[10px] font-bold inline-flex items-center gap-1",
                            item.daysOfStockRemaining <= 2
                              ? "bg-rose-100 text-rose-800"
                              : "bg-amber-100 text-amber-800"
                          )}
                        >
                          <Clock className="w-2.5 h-2.5" />
                          {item.daysOfStockRemaining}d
                        </span>
                      </td>
                      <td className="p-3 text-right font-bold text-slate-900">
                        {item.reorderQuantity} {item.unit}
                      </td>
                      <td className="p-3 text-right font-bold text-slate-900">
                        {formatCurrency(itemCost, true)}
                      </td>
                      <td className="p-3 text-slate-600 text-[11px]">
                        <div className="truncate max-w-[130px]" title={item.primarySupplier.name}>
                          {item.primarySupplier.name}
                        </div>
                        <div className="text-slate-400 text-[10px]">
                          Lead: {item.primarySupplier.leadTimeDays} days
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Footer Actions */}
          <div className="p-4 md:p-5 border-t border-slate-100 bg-slate-50/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-slate-500">
              Purchasing terms: Standard vendor Net-30 credit agreement.
            </div>

            <div className="flex items-center gap-2.5 self-end sm:self-auto">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200/60 rounded-xl transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDispatch}
                disabled={selectedItems.length === 0 || isSuccessDispatched}
                className={cn(
                  "px-5 py-2.5 rounded-xl text-xs font-bold text-white shadow-sm flex items-center gap-2 transition-all cursor-pointer",
                  selectedItems.length === 0 || isSuccessDispatched
                    ? "bg-slate-300 cursor-not-allowed"
                    : "bg-orange-500 hover:bg-orange-600 active:scale-98"
                )}
              >
                <ShoppingCart className="w-4 h-4" />
                <span>
                  Dispatch Requisition ({selectedItems.length} SKUs •{" "}
                  {formatCurrency(totalReplenishmentCost)})
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
