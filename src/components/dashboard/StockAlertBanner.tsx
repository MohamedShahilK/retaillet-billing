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
    <div className="flex items-center justify-between px-4 py-3 bg-[#FFF5F1] border border-[#FED7C2] rounded-xl text-xs md:text-sm text-slate-700 animate-in fade-in duration-200">
      <div className="flex items-center gap-2.5">
        <AlertCircle className="w-4 h-4 text-orange-500 shrink-0" />
        <p className="leading-tight">
          Your Product{" "}
          <strong className="font-semibold text-slate-900">
            {alert.productName}
          </strong>{" "}
          is running Low, already below {alert.threshold} Pcs.,{" "}
          <button
            onClick={() => onAddStock && onAddStock(alert.id)}
            className="font-semibold text-orange-600 hover:text-orange-700 underline underline-offset-2 transition-colors cursor-pointer"
          >
            Add Stock
          </button>
        </p>
      </div>

      {/* Dismiss Button */}
      <button
        onClick={() => setIsVisible(false)}
        className="p-1 text-slate-400 hover:text-slate-600 rounded-md hover:bg-orange-100/50 transition-colors shrink-0 ml-2"
        aria-label="Dismiss stock alert"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
