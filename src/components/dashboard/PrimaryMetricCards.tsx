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
            className="relative p-5 rounded-2xl bg-white border border-slate-200/80 shadow-sm hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 overflow-hidden"
          >
            <div
              className={cn(
                "absolute top-0 inset-x-0 h-1",
                card.id === "total-sales" && "bg-gradient-to-r from-indigo-500 to-violet-500",
                card.id === "total-sales-return" && "bg-gradient-to-r from-rose-500 to-orange-500",
                card.id === "total-purchase" && "bg-gradient-to-r from-emerald-500 to-teal-500",
                card.id === "total-purchase-return" && "bg-gradient-to-r from-blue-500 to-cyan-500"
              )}
            />
            <div className="flex items-center gap-3.5">
              {/* Tinted Icon Box */}
              <div
                className={cn(
                  "flex items-center justify-center w-11 h-11 rounded-xl shrink-0",
                  card.id === "total-sales" && "bg-indigo-50 text-indigo-600",
                  card.id === "total-sales-return" && "bg-rose-50 text-rose-600",
                  card.id === "total-purchase" && "bg-emerald-50 text-emerald-600",
                  card.id === "total-purchase-return" && "bg-blue-50 text-blue-600"
                )}
              >
                <IconComponent className="w-5 h-5" />
              </div>

              {/* Title & Amount */}
              <div className="flex-1 min-w-0">
                <span className="text-xs font-medium text-slate-500 block truncate">
                  {card.title}
                </span>
                <div className="flex items-center justify-between gap-2 mt-0.5">
                  <h3 className="text-xl md:text-2xl font-bold tracking-tight text-slate-900 truncate">
                    {card.value}
                  </h3>

                  {/* Trend Pill */}
                  <span
                    className={cn(
                      "inline-flex items-center gap-0.5 px-2 py-0.5 text-[11px] font-semibold rounded-full shrink-0",
                      isUp
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-rose-50 text-rose-700"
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
