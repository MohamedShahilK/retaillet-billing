/**
 * @fileoverview Visual Alert Card for Low Stock Items & Automated Replenishment
 * @module components/inventory/LowStockAlertCard
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI Standards v1.2.0 (STANDARDS.md)
 * - Highlights critical shortages, days of stock remaining, and burn rates
 * - One-click purchase requisition dispatch
 * - Deep link to inspect product lifecycle history
 *
 * @author Senior Inventory & Stock Ledger Engineer
 */

"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  TrendingDown,
  Clock,
  Truck,
  ShoppingCart,
  CheckCircle2,
  History,
  DollarSign,
  ShieldAlert,
} from "lucide-react";
import { LowStockItem, StockUrgency } from "@/types/inventory-management";
import { formatCurrency, cn } from "@/lib/utils";

export interface LowStockAlertCardProps {
  /** Low stock data model */
  item: LowStockItem;
  /** Callback fired for one-click purchase requisition */
  onOneClickReorder: (item: LowStockItem) => void;
  /** Callback to inspect product lifecycle timeline */
  onViewHistory: (productId: string) => void;
}

/**
 * Returns urgency-specific badge colors and labels
 */
function getUrgencyBadge(urgency: StockUrgency) {
  switch (urgency) {
    case "CRITICAL":
      return {
        label: "CRITICAL DEPLETION",
        badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
        barClass: "bg-rose-500",
      };
    case "HIGH":
      return {
        label: "HIGH URGENCY",
        badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
        barClass: "bg-amber-500",
      };
    case "MEDIUM":
    default:
      return {
        label: "MODERATE SHORTAGE",
        badgeClass: "bg-blue-50 text-blue-700 border-blue-200",
        barClass: "bg-blue-500",
      };
  }
}

/**
 * Visual Low Stock Alert Card Component
 */
export function LowStockAlertCard({
  item,
  onOneClickReorder,
  onViewHistory,
}: LowStockAlertCardProps) {
  const [isOrdered, setIsOrdered] = useState(false);
  const urgencyConfig = getUrgencyBadge(item.urgency);

  const handleReorder = () => {
    setIsOrdered(true);
    onOneClickReorder(item);
    setTimeout(() => {
      setIsOrdered(false);
    }, 4000);
  };

  // Stock vs Threshold percentage for gauge
  const stockRatio = Math.min(
    Math.round((item.currentStock / item.minThreshold) * 100),
    100
  );

  const estimatedReorderCost = item.reorderQuantity * item.unitCost;

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs hover:shadow-md transition-all duration-200 flex flex-col justify-between overflow-hidden">
      {/* Top Card Body */}
      <div className="p-5 space-y-4">
        {/* Badges strip */}
        <div className="flex items-center justify-between gap-2">
          <span
            className={cn(
              "text-[10px] font-extrabold tracking-wider px-2 py-0.5 rounded-full border flex items-center gap-1",
              urgencyConfig.badgeClass
            )}
          >
            <ShieldAlert className="w-3 h-3 shrink-0" />
            {urgencyConfig.label}
          </span>
          <span className="text-xs font-mono font-medium text-slate-500">
            {item.sku}
          </span>
        </div>

        {/* Product Details */}
        <div>
          <h3 className="text-base font-bold text-slate-900 tracking-tight line-clamp-1">
            {item.productName}
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Category: <strong className="text-slate-700">{item.category}</strong> • Brand: {item.brand}
          </p>
        </div>

        {/* Stock Level Progress Indicator */}
        <div className="space-y-1.5 p-3 rounded-xl bg-slate-50 border border-slate-100">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500 font-medium">On-Hand Stock</span>
            <span className="font-extrabold text-slate-900">
              {item.currentStock}{" "}
              <span className="text-slate-400 font-normal">
                / {item.minThreshold} min
              </span>
            </span>
          </div>

          {/* Gauge Bar */}
          <div className="w-full bg-slate-200/80 rounded-full h-2 overflow-hidden">
            <div
              className={cn("h-2 transition-all duration-500", urgencyConfig.barClass)}
              style={{ width: `${Math.max(stockRatio, 6)}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-500 pt-0.5">
            <span className="flex items-center gap-1 text-rose-600 font-semibold">
              <Clock className="w-3 h-3" />
              {item.daysOfStockRemaining} days left
            </span>
            <span>Velocity: ~{item.averageDailySales}/day</span>
          </div>
        </div>

        {/* Requisition Meta Details */}
        <div className="grid grid-cols-2 gap-2 text-xs pt-1">
          <div className="space-y-0.5">
            <span className="text-[11px] text-slate-400 block">
              Suggested Order
            </span>
            <span className="font-bold text-slate-800">
              {item.reorderQuantity} {item.unit}
            </span>
          </div>
          <div className="space-y-0.5 text-right">
            <span className="text-[11px] text-slate-400 block">
              Estimated Outlay
            </span>
            <span className="font-bold text-slate-900">
              {formatCurrency(estimatedReorderCost, true)}
            </span>
          </div>
        </div>

        {/* Supplier Info */}
        <div className="flex items-center gap-2 text-[11px] text-slate-500 pt-1 border-t border-slate-100">
          <Truck className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="truncate">
            Vendor: <strong>{item.primarySupplier.name}</strong> ({item.primarySupplier.leadTimeDays}d lead)
          </span>
        </div>
      </div>

      {/* Card Footer Actions */}
      <div className="p-3.5 bg-slate-50/70 border-t border-slate-100 flex items-center justify-between gap-2">
        <button
          onClick={() => onViewHistory(item.productId)}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 transition-colors cursor-pointer"
        >
          <History className="w-3.5 h-3.5" />
          <span>Lifecycle</span>
        </button>

        <button
          onClick={handleReorder}
          disabled={isOrdered}
          className={cn(
            "inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all shadow-2xs cursor-pointer",
            isOrdered
              ? "bg-emerald-600 text-white"
              : "bg-orange-500 hover:bg-orange-600 text-white active:scale-98"
          )}
        >
          {isOrdered ? (
            <>
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>PO Dispatched</span>
            </>
          ) : (
            <>
              <ShoppingCart className="w-3.5 h-3.5" />
              <span>1-Click Reorder</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
