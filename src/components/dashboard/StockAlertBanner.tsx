/**
 * @fileoverview Low Stock Alert Banner for Retaillet Dashboard
 * @module components/dashboard/StockAlertBanner
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI Standards v1.0 (STANDARDS.md)
 * - Highlights critical inventory shortages with direct replenishment CTA
 *
 * @author Senior Development Team
 */

"use client";

import React, { useState } from "react";
import { AlertCircle, X } from "lucide-react";
import { LowStockAlertItem } from "@/types/dashboard";

export interface StockAlertBannerProps {
  /** Low stock product data */
  alert: LowStockAlertItem;
  /** Callback when user clicks 'Add Stock' */
  onAddStock?: (productId: string) => void;
}

/**
 * Stock Alert Banner Component
 * Displays a soft peach notification banner when any item falls below the safety reorder limit.
 */
export function StockAlertBanner({ alert, onAddStock }: StockAlertBannerProps) {
  const [isVisible, setIsVisible] = useState(true);

  if (!isVisible) return null;

  return (
    <div className="flex items-center justify-between px-4 py-3 bg-amber-50/90 border border-amber-200/80 rounded-2xl text-xs md:text-sm text-slate-700 shadow-2xs">
      <div className="flex items-center gap-3">
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800 shrink-0">
          <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
          Low Stock
        </span>
        <p className="leading-tight">
          <strong className="font-semibold text-slate-900">
            {alert.productName}
          </strong>{" "}
          is below {alert.threshold} pcs.{" "}
          <button
            onClick={() => onAddStock && onAddStock(alert.id)}
            className="font-semibold text-indigo-600 hover:text-indigo-700 underline underline-offset-2 transition-colors ml-1"
          >
            Restock now →
          </button>
        </p>
      </div>

      <button
        onClick={() => setIsVisible(false)}
        className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-amber-100/60 transition-colors shrink-0 ml-2"
        aria-label="Dismiss stock alert"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
