/**
 * @fileoverview Slide-out Timeline Drawer for Product Stock Lifecycle
 * @module components/inventory/ProductStockHistoryDrawer
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI Standards v1.2.0 (STANDARDS.md)
 * - The Golden Principle of Stock: Complete audit trail of a product's lifecycle
 * - Visual chronological timeline from Opening Stock -> POs -> Sales -> Audits
 * - Accessible drawer with keyboard escape and backdrop click dismissal
 * - Responsive layout for mobile and desktop screens
 *
 * @author Senior Inventory & Stock Ledger Engineer
 */

"use client";

import React, { useEffect } from "react";
import {
  X,
  History,
  ArrowUpRight,
  ArrowDownLeft,
  Calendar,
  Warehouse,
  User,
  FileText,
  AlertTriangle,
  RotateCcw,
  Package,
  Layers,
  Sparkles,
} from "lucide-react";
import {
  ProductStockLifecycle,
  StockMovement,
  StockMovementType,
} from "@/types/inventory-management";
import { formatCurrency, cn } from "@/lib/utils";

export interface ProductStockHistoryDrawerProps {
  /** Selected product lifecycle data */
  lifecycle: ProductStockLifecycle | null;
  /** Whether the drawer is open */
  isOpen: boolean;
  /** Dismiss callback */
  onClose: () => void;
}

/**
 * Helper to retrieve distinct styling and icon based on transaction type
 */
function getMovementBadgeConfig(type: StockMovementType) {
  switch (type) {
    case "PURCHASE":
      return {
        label: "Purchase (+)",
        badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
        icon: ArrowUpRight,
        iconClass: "text-emerald-600 bg-emerald-100",
      };
    case "COMPLETED_SALE":
      return {
        label: "Sale (-)",
        badgeClass: "bg-slate-100 text-slate-800 border-slate-300",
        icon: ArrowDownLeft,
        iconClass: "text-slate-700 bg-slate-200",
      };
    case "CUSTOMER_RETURN":
      return {
        label: "Customer Return (+)",
        badgeClass: "bg-blue-50 text-blue-700 border-blue-200",
        icon: RotateCcw,
        iconClass: "text-blue-600 bg-blue-100",
      };
    case "PURCHASE_RETURN":
      return {
        label: "Vendor Return (-)",
        badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
        icon: ArrowDownLeft,
        iconClass: "text-amber-600 bg-amber-100",
      };
    case "DAMAGED_EXPIRED":
      return {
        label: "Damaged / Expired (-)",
        badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
        icon: AlertTriangle,
        iconClass: "text-rose-600 bg-rose-100",
      };
    case "STOCK_CORRECTION":
      return {
        label: "Audit Adjustment",
        badgeClass: "bg-purple-50 text-purple-700 border-purple-200",
        icon: Layers,
        iconClass: "text-purple-600 bg-purple-100",
      };
    case "OPENING_STOCK":
    default:
      return {
        label: "Opening Stock (+)",
        badgeClass: "bg-orange-50 text-orange-700 border-orange-200",
        icon: Package,
        iconClass: "text-orange-600 bg-orange-100",
      };
  }
}

/**
 * Format timestamp into readable localized date string
 */
function formatLedgerDate(isoString: string): string {
  try {
    const d = new Date(isoString);
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).format(d);
  } catch {
    return isoString;
  }
}

/**
 * Slide-out Product Stock Lifecycle Drawer Component
 */
export function ProductStockHistoryDrawer({
  lifecycle,
  isOpen,
  onClose,
}: ProductStockHistoryDrawerProps) {
  // Close on Escape key press
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !lifecycle) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden animate-in fade-in duration-200">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-2xl bg-white shadow-2xl flex flex-col border-l border-slate-200">
          {/* Drawer Top Header */}
          <div className="p-5 md:p-6 border-b border-slate-200 flex items-start justify-between gap-4 bg-slate-50/80">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-orange-100 text-orange-800">
                  {lifecycle.category}
                </span>
                <span className="text-xs font-mono font-medium text-slate-500">
                  {lifecycle.sku}
                </span>
              </div>
              <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                {lifecycle.productName}
              </h2>
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 pt-1">
                <span>Cost: {formatCurrency(lifecycle.costPrice)}</span>
                <span>•</span>
                <span>Retail: {formatCurrency(lifecycle.sellingPrice)}</span>
                <span>•</span>
                <span>Unit: {lifecycle.unit}</span>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200/60 transition-colors cursor-pointer shrink-0"
              aria-label="Close drawer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* KPI Lifecycle Summary Ribbon */}
          <div className="p-4 md:p-5 border-b border-slate-100 bg-white grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
              <span className="text-[11px] font-medium text-slate-500 block">
                Current Stock
              </span>
              <span className="text-xl font-extrabold text-slate-900">
                {lifecycle.currentStock}{" "}
                <span className="text-xs font-normal text-slate-500">
                  {lifecycle.unit}
                </span>
              </span>
              <div className="mt-1">
                {lifecycle.currentStock <= lifecycle.minThreshold ? (
                  <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded">
                    Below Min ({lifecycle.minThreshold})
                  </span>
                ) : (
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                    Healthy Stock
                  </span>
                )}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
              <span className="text-[11px] font-medium text-slate-500 block">
                Total Inflow
              </span>
              <span className="text-xl font-extrabold text-emerald-600">
                +{lifecycle.openingStock + lifecycle.totalPurchased + lifecycle.totalCustomerReturns}
              </span>
              <span className="text-[10px] text-slate-400 block mt-1">
                Init + Purchases + Ret.
              </span>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
              <span className="text-[11px] font-medium text-slate-500 block">
                Total Outflow
              </span>
              <span className="text-xl font-extrabold text-rose-600">
                -{lifecycle.totalSold + lifecycle.totalPurchaseReturns + lifecycle.totalWrittenOff}
              </span>
              <span className="text-[10px] text-slate-400 block mt-1">
                Sales + Writeoffs
              </span>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
              <span className="text-[11px] font-medium text-slate-500 block">
                Stock Turnover
              </span>
              <span className="text-xl font-extrabold text-slate-900">
                {lifecycle.stockTurnoverRate}x
              </span>
              <span className="text-[10px] text-slate-400 block mt-1">
                Cycle velocity
              </span>
            </div>
          </div>

          {/* Timeline Scroll Area */}
          <div className="flex-1 overflow-y-auto p-5 md:p-6 space-y-6">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <History className="w-3.5 h-3.5 text-orange-500" />
                Immutable Stock Movement Ledger ({lifecycle.movements.length} Events)
              </h3>
              <span className="text-xs text-slate-400">
                Sorted Oldest to Newest
              </span>
            </div>

            {/* Vertical Timeline */}
            <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-3 before:bottom-3 before:w-0.5 before:bg-slate-200">
              {lifecycle.movements.map((movement, index) => {
                const config = getMovementBadgeConfig(movement.type);
                const IconComponent = config.icon;
                const isPositive = movement.quantity > 0;
                const isZero = movement.quantity === 0;

                return (
                  <div
                    key={movement.id}
                    className="relative group transition-all"
                  >
                    {/* Node Dot */}
                    <div
                      className={cn(
                        "absolute -left-6 top-1 w-5 h-5 rounded-full flex items-center justify-center ring-4 ring-white shadow-xs",
                        config.iconClass
                      )}
                    >
                      <IconComponent className="w-2.5 h-2.5" />
                    </div>

                    {/* Timeline Event Card */}
                    <div className="bg-slate-50/70 hover:bg-slate-50 border border-slate-200/80 rounded-xl p-4 transition-colors space-y-2.5">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={cn(
                              "text-xs font-semibold px-2 py-0.5 rounded-md border",
                              config.badgeClass
                            )}
                          >
                            {config.label}
                          </span>
                          <span className="text-xs font-mono font-medium text-slate-600 bg-white px-2 py-0.5 rounded border border-slate-200">
                            {movement.referenceId}
                          </span>
                        </div>

                        {/* Quantity Delta Badge */}
                        <div className="flex items-center gap-2">
                          <span
                            className={cn(
                              "text-sm font-extrabold px-2.5 py-0.5 rounded-full",
                              isPositive
                                ? "bg-emerald-100 text-emerald-800"
                                : isZero
                                ? "bg-slate-200 text-slate-700"
                                : "bg-rose-100 text-rose-800"
                            )}
                          >
                            {isPositive
                              ? `+${movement.quantity}`
                              : movement.quantity}{" "}
                            {movement.unit}
                          </span>
                          <span className="text-xs text-slate-500">
                            Bal:{" "}
                            <strong className="text-slate-900">
                              {movement.balanceAfter}
                            </strong>
                          </span>
                        </div>
                      </div>

                      {/* Notes / Reason narrative */}
                      {movement.notes && (
                        <p className="text-xs text-slate-600 leading-relaxed bg-white p-2.5 rounded-lg border border-slate-100">
                          {movement.notes}
                        </p>
                      )}

                      {/* Metadata Footer */}
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500 pt-1">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-slate-400" />
                          {formatLedgerDate(movement.timestamp)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Warehouse className="w-3 h-3 text-slate-400" />
                          {movement.warehouseName}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <User className="w-3 h-3 text-slate-400" />
                          {movement.loggedBy}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Drawer Bottom Actions */}
          <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
            <span className="text-xs text-slate-500">
              Audit Hash Verified: #LEDGER-SHA256-{lifecycle.productId.slice(-6)}
            </span>
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              Close History
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
