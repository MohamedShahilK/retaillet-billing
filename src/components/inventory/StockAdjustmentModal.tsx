/**
 * @fileoverview Modal Form for Physical Inventory Stock Adjustments & Corrections
 * @module components/inventory/StockAdjustmentModal
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI Standards v1.2.0 (STANDARDS.md)
 * - The Golden Principle of Stock: Adjusting physical stock creates an immutable
 *   audit ledger movement automatically, maintaining traceability.
 * - Reason codes:
 *   - DAMAGE (Damaged during handling, shipping, or display)
 *   - EXPIRY (Exceeded shelf life/expiration)
 *   - THEFT_LOSS (Unaccounted shrinkage discovered in physical count)
 *   - PHYSICAL_COUNT_DISCREPANCY (Audit reconciliation difference)
 *   - DATA_ENTRY_ERROR (Correction of previous operator mistake)
 * - Auto-computes unit variance and monetary delta in real-time.
 *
 * @author Senior Inventory & Stock Ledger Engineer
 */

"use client";

import React, { useState, useEffect } from "react";
import {
  X,
  SlidersHorizontal,
  AlertTriangle,
  CheckCircle2,
  Package,
  Warehouse,
  DollarSign,
  FileText,
  User,
  Info,
} from "lucide-react";
import {
  StockAdjustmentReason,
  WarehouseLocation,
  StockAdjustment,
} from "@/types/inventory-management";
import {
  DEFAULT_WAREHOUSES,
  TrackedProductInfo,
} from "@/lib/stock-ledger-utils";
import { stockLedgerStore } from "@/lib/stock-ledger-store";
import { retailletApi, BackendProduct } from "@/lib/api";
import { formatCurrency, cn } from "@/lib/utils";

export interface StockAdjustmentModalProps {
  /** Whether the modal is visible */
  isOpen: boolean;
  /** Modal close callback */
  onClose: () => void;
  /** Optional pre-selected product ID */
  initialProductId?: string;
  /** Callback fired when adjustment is successfully committed */
  onAdjustmentSuccess?: (adjustment: StockAdjustment) => void;
}

const REASON_OPTIONS: {
  value: StockAdjustmentReason;
  label: string;
  description: string;
}[] = [
  {
    value: "PHYSICAL_COUNT_DISCREPANCY",
    label: "Physical Count Discrepancy",
    description: "Cycle count or periodic audit difference on shelf",
  },
  {
    value: "DAMAGE",
    label: "Damaged Goods Write-off",
    description: "Broken packaging, liquid spill, or handling damage",
  },
  {
    value: "EXPIRY",
    label: "Expired Batch Disposal",
    description: "Product passed best-before or expiration date",
  },
  {
    value: "THEFT_LOSS",
    label: "Theft / Unaccounted Shrinkage",
    description: "Missing inventory without sales invoice record",
  },
  {
    value: "DATA_ENTRY_ERROR",
    label: "Data Entry Correction",
    description: "Typo or clerical correction of previous transaction",
  },
  {
    value: "OTHER",
    label: "Other Operational Reason",
    description: "Specific justification detailed in audit notes",
  },
];

export function StockAdjustmentModal({
  isOpen,
  onClose,
  initialProductId,
  onAdjustmentSuccess,
}: StockAdjustmentModalProps) {
  const [productList, setProductList] = useState<TrackedProductInfo[]>([]);
  const [warehouses] = useState<WarehouseLocation[]>(DEFAULT_WAREHOUSES);

  // Form State
  const [selectedProductId, setSelectedProductId] = useState<string>(
    initialProductId || ""
  );
  const [selectedWarehouseId, setSelectedWarehouseId] = useState<string>(
    DEFAULT_WAREHOUSES[0].id
  );
  const [physicalCountInput, setPhysicalCountInput] = useState<string>("");
  const [reason, setReason] = useState<StockAdjustmentReason>(
    "PHYSICAL_COUNT_DISCREPANCY"
  );
  const [notes, setNotes] = useState<string>("");
  const [operatorName, setOperatorName] = useState<string>("Stock Auditor");

  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    async function loadCatalog() {
      try {
        const res = await retailletApi.getProducts({ limit: 100 });
        if (isMounted && res.data && res.data.length > 0) {
          const mapped: TrackedProductInfo[] = res.data.map((p: BackendProduct) => ({
            id: p.id,
            name: p.name,
            sku: p.sku,
            category: p.category?.name || "General",
            brand: p.brand?.name || "Generic",
            unit: p.unit?.short_code || "pcs",
            costPrice: Number(p.cost_price) || 0,
            sellingPrice: Number(p.selling_price) || 0,
            minThreshold: Number(p.low_stock_threshold) || 5,
          }));
          setProductList(mapped);
          if (!selectedProductId && mapped[0]) {
            setSelectedProductId(mapped[0].id);
          }
        }
      } catch {
        // safe offline
      }
    }

    loadCatalog();
    return () => {
      isMounted = false;
    };
  }, [isOpen, selectedProductId]);

  // Feedback State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successResult, setSuccessResult] = useState<StockAdjustment | null>(
    null
  );

  // Sync initialProductId when prop changes
  useEffect(() => {
    if (initialProductId) {
      setSelectedProductId(initialProductId);
    }
  }, [initialProductId]);

  // Selected product metadata & current system balance
  const activeProduct = productList.find((p) => p.id === selectedProductId);
  const systemStock = activeProduct
    ? stockLedgerStore.getProductCurrentBalance(activeProduct.id)
    : 0;

  // Initialize physical count input to current system stock when product changes
  useEffect(() => {
    if (isOpen && activeProduct) {
      setPhysicalCountInput(String(systemStock));
      setErrorMessage(null);
      setSuccessResult(null);
    }
  }, [selectedProductId, isOpen, systemStock]);

  // Derived Variance & Monetary impact
  const parsedPhysicalCount = parseFloat(physicalCountInput);
  const isValidCount =
    !isNaN(parsedPhysicalCount) && parsedPhysicalCount >= 0;
  const variance = isValidCount ? parsedPhysicalCount - systemStock : 0;
  const unitCost = activeProduct?.costPrice ?? 0;
  const financialImpact = Math.round(variance * unitCost * 100) / 100;

  // Escape key handler
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!isValidCount) {
      setErrorMessage("Please enter a valid non-negative physical count.");
      return;
    }

    if (variance === 0) {
      setErrorMessage(
        "Physical count matches current system stock (0 variance). Adjust count or select cancel."
      );
      return;
    }

    if (!notes.trim() || notes.trim().length < 5) {
      setErrorMessage(
        "Detailed audit notes (minimum 5 characters) are mandatory to explain this stock delta."
      );
      return;
    }

    const warehouse = warehouses.find(
      (w) => w.id === selectedWarehouseId
    );
    const warehouseName = warehouse
      ? warehouse.name
      : "Main Central Warehouse";

    setIsSubmitting(true);

    try {
      const { adjustment } = stockLedgerStore.recordAdjustment({
        productId: selectedProductId,
        warehouseId: selectedWarehouseId,
        warehouseName,
        physicalQuantity: parsedPhysicalCount,
        reason,
        notes: notes.trim(),
        countedBy: operatorName.trim() || "Stock Controller",
      });

      setSuccessResult(adjustment);
      if (onAdjustmentSuccess) {
        onAdjustmentSuccess(adjustment);
      }
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to record adjustment."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetAndClose = () => {
    setSuccessResult(null);
    setNotes("");
    setErrorMessage(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto animate-in fade-in duration-200">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity"
        onClick={() => !isSubmitting && handleResetAndClose()}
        aria-hidden="true"
      />

      <div className="min-h-full flex items-center justify-center p-4">
        <div className="relative w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden transform transition-all">
          {/* Header */}
          <div className="p-5 md:p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-purple-50 flex items-center justify-center text-purple-600">
                <SlidersHorizontal className="w-5 h-5 stroke-[2.5]" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                  Record Stock Adjustment
                </h2>
                <p className="text-xs text-slate-500">
                  Physical count reconciliation & write-off audit voucher
                </p>
              </div>
            </div>

            <button
              onClick={handleResetAndClose}
              disabled={isSubmitting}
              className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200/60 transition-colors cursor-pointer"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Success Notification Banner */}
          {successResult ? (
            <div className="p-6 space-y-4 text-center">
              <div className="w-14 h-14 mx-auto rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Adjustment Voucher Generated!
                </h3>
                <p className="text-xs font-mono font-semibold text-emerald-700 mt-1">
                  {successResult.voucherNumber} • Balance Reconciled
                </p>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-left text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-500">Product:</span>
                  <span className="font-semibold text-slate-900">
                    {successResult.productName}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">System Count:</span>
                  <span className="text-slate-700">
                    {successResult.systemQuantity} units
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Physical Count:</span>
                  <span className="font-semibold text-slate-900">
                    {successResult.physicalQuantity} units
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-2 font-medium">
                  <span className="text-slate-600">Net Quantity Delta:</span>
                  <span
                    className={
                      successResult.varianceQuantity >= 0
                        ? "text-emerald-600 font-bold"
                        : "text-rose-600 font-bold"
                    }
                  >
                    {successResult.varianceQuantity >= 0
                      ? `+${successResult.varianceQuantity}`
                      : successResult.varianceQuantity}{" "}
                    units (
                    {formatCurrency(successResult.totalVarianceCost, true)})
                  </span>
                </div>
                <div className="flex justify-between text-slate-500 text-[11px] pt-1">
                  <span>Ledger Status:</span>
                  <span className="text-emerald-700 font-semibold">
                    Immutable Entry Logged
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleResetAndClose}
                className="w-full py-2.5 px-4 bg-orange-500 hover:bg-orange-600 text-white font-semibold rounded-xl text-sm transition-colors cursor-pointer"
              >
                Done & Return to Ledger
              </button>
            </div>
          ) : (
            /* Adjustment Form */
            <form onSubmit={handleSubmit} className="p-5 md:p-6 space-y-5">
              {errorMessage && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2.5 text-xs text-rose-700">
                  <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                  <p>{errorMessage}</p>
                </div>
              )}

              {/* Step 1: Select Product */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 flex items-center justify-between">
                  <span>Select Product</span>
                  {activeProduct && (
                    <span className="text-slate-500 font-normal">
                      SKU: {activeProduct.sku}
                    </span>
                  )}
                </label>
                <select
                  value={selectedProductId}
                  onChange={(e) => setSelectedProductId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs md:text-sm text-slate-900 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all cursor-pointer"
                >
                  {productList.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.sku}) — Cost: ${p.costPrice.toFixed(2)}
                    </option>
                  ))}
                </select>
              </div>

              {/* Step 2: Warehouse Location */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">
                  Warehouse / Store Location
                </label>
                <select
                  value={selectedWarehouseId}
                  onChange={(e) => setSelectedWarehouseId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs md:text-sm text-slate-900 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all cursor-pointer"
                >
                  {warehouses.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name} ({w.city})
                    </option>
                  ))}
                </select>
              </div>

              {/* Step 3: Count Comparison Grid */}
              <div className="grid grid-cols-2 gap-3 p-3.5 bg-slate-50 rounded-xl border border-slate-200/80">
                <div>
                  <span className="text-[11px] font-medium text-slate-500 block">
                    Current System Stock
                  </span>
                  <div className="flex items-baseline gap-1 mt-1">
                    <span className="text-xl font-bold text-slate-900">
                      {systemStock}
                    </span>
                    <span className="text-xs text-slate-500">
                      {activeProduct?.unit}
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-400 block mt-0.5">
                    Recorded in ledger
                  </span>
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-700 block">
                    Actual Physical Count *
                  </label>
                  <div className="flex items-center gap-1.5 mt-1">
                    <input
                      type="number"
                      step="1"
                      min="0"
                      required
                      value={physicalCountInput}
                      onChange={(e) => setPhysicalCountInput(e.target.value)}
                      placeholder="0"
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-sm font-bold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                    />
                    <span className="text-xs text-slate-500 shrink-0">
                      {activeProduct?.unit}
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-400 block mt-0.5">
                    Verified on shelf
                  </span>
                </div>
              </div>

              {/* Dynamic Delta Calculation Preview */}
              {isValidCount && variance !== 0 && (
                <div
                  className={cn(
                    "p-3 rounded-xl border flex items-center justify-between text-xs",
                    variance > 0
                      ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                      : "bg-rose-50 border-rose-200 text-rose-800"
                  )}
                >
                  <div className="space-y-0.5">
                    <span className="font-semibold block">
                      {variance > 0
                        ? "Stock Surplus Detected"
                        : "Stock Deficit / Write-off"}
                    </span>
                    <span className="text-[11px] opacity-90">
                      Unit Delta: {variance > 0 ? `+${variance}` : variance}{" "}
                      {activeProduct?.unit}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="font-bold text-sm block">
                      {formatCurrency(financialImpact, true)}
                    </span>
                    <span className="text-[10px] opacity-80">
                      Financial Valuation Delta
                    </span>
                  </div>
                </div>
              )}

              {/* Step 4: Reason Code & Description */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">
                  Reason Categorization Code *
                </label>
                <select
                  value={reason}
                  onChange={(e) =>
                    setReason(e.target.value as StockAdjustmentReason)
                  }
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs md:text-sm text-slate-900 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all cursor-pointer"
                >
                  {REASON_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label} — {opt.description}
                    </option>
                  ))}
                </select>
              </div>

              {/* Step 5: Explanatory Audit Notes */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 flex items-center justify-between">
                  <span>Explanatory Audit Notes *</span>
                  <span className="text-[10px] text-slate-400">
                    Mandatory for compliance
                  </span>
                </label>
                <textarea
                  rows={3}
                  required
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="State root cause (e.g., Damaged packaging dropped during morning shelf restocking; scrapped safely)."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs md:text-sm text-slate-900 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all resize-none"
                />
              </div>

              {/* Step 6: Operator Info */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">
                  Stock Controller / Auditor Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    required
                    value={operatorName}
                    onChange={(e) => setOperatorName(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs md:text-sm text-slate-900 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                  />
                </div>
              </div>

              {/* Actions Footer */}
              <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={handleResetAndClose}
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || variance === 0}
                  className={cn(
                    "px-5 py-2.5 rounded-xl text-xs font-bold text-white shadow-sm transition-all cursor-pointer flex items-center gap-1.5",
                    variance === 0
                      ? "bg-slate-300 cursor-not-allowed"
                      : "bg-orange-500 hover:bg-orange-600 active:scale-98"
                  )}
                >
                  {isSubmitting ? (
                    <span>Committing to Ledger...</span>
                  ) : (
                    <span>Authorize & Update Ledger</span>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
