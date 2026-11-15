/**
 * @fileoverview Primary High-Contrast Colored Metric Cards
 * @module components/dashboard/PrimaryMetricCards
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI Standards v1.0 (STANDARDS.md)
 * - Exact layout & color palette matching Retaillet reference design
 * - Responsive 4-card grid: 1 col on mobile, 2 col on tablet, 4 col on desktop
 *
 * @author Senior Development Team
 */

"use client";

import React from "react";
import {
  FileText,
  RefreshCw,
  Gift,
  Shield,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { PrimaryMetricCard } from "@/types/dashboard";

const ICON_MAP = {
  FileText,
  RefreshCw,
  Gift,
  Shield,
};

export interface PrimaryMetricCardsProps {
  /** Array of 4 primary metric objects */
  cards: PrimaryMetricCard[];
}

/**
 * Primary Metric Cards Grid
 * Renders the 4 top high-impact KPI cards for gross sales, sales returns, purchases, and purchase returns.
 */
export function PrimaryMetricCards({ cards }: PrimaryMetricCardsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card) => {
        const IconComponent = ICON_MAP[card.iconName] || FileText;
        const isUp = card.trendDirection === "up";

        return (
          <div
            key={card.id}
            className={cn(
              "relative p-5 rounded-2xl text-white shadow-sm transition-transform duration-200 hover:-translate-y-0.5",
              card.bgColor
            )}
          >
            <div className="flex items-center gap-3.5">
              {/* White Icon Box */}
              <div className="flex items-center justify-center w-11 h-11 bg-white rounded-xl shadow-xs shrink-0">
                <IconComponent
                  className={cn(
                    "w-5 h-5",
                    card.id === "total-sales" && "text-orange-500",
                    card.id === "total-sales-return" && "text-slate-900",
                    card.id === "total-purchase" && "text-emerald-600",
                    card.id === "total-purchase-return" && "text-blue-600"
                  )}
                />
              </div>

              {/* Title & Amount */}
              <div className="flex-1 min-w-0">
                <span className="text-xs font-medium text-white/80 block truncate">
                  {card.title}
                </span>
                <div className="flex items-center justify-between gap-2 mt-0.5">
                  <h3 className="text-xl md:text-2xl font-bold tracking-tight truncate">
                    {card.value}
                  </h3>

                  {/* Trend Pill */}
                  <span
                    className={cn(
                      "inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[11px] font-semibold rounded-md shrink-0",
                      card.accentColor
                    )}
                  >
                    {isUp ? (
                      <ArrowUp className="w-2.5 h-2.5 stroke-[2.5]" />
                    ) : (
                      <ArrowDown className="w-2.5 h-2.5 stroke-[2.5]" />
                    )}
                    {card.trend}
                  </span>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
