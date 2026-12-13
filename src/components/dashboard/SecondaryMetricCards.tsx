/**
 * @fileoverview Secondary White Metric Cards with Trend Insights
 * @module components/dashboard/SecondaryMetricCards
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI Standards v1.0 (STANDARDS.md)
 * - White elevation cards with domain icons, trend rates, and 'View All' links
 * - Full responsive flex/grid behavior
 *
 * @author Senior Development Team
 */

"use client";

import React from "react";
import Link from "next/link";
import {
  Layers,
  Clock,
  Crosshair,
  Hash,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { SecondaryMetricCard } from "@/types/dashboard";

const ICON_MAP = {
  Layers,
  Clock,
  Crosshair,
  Hash,
};

export interface SecondaryMetricCardsProps {
  /** Array of 4 secondary metrics */
  cards: SecondaryMetricCard[];
}

/**
 * Secondary Metric Cards Grid
 * Displays Profit, Invoice Due, Total Expenses, and Total Payment Returns.
 */
export function SecondaryMetricCards({ cards }: SecondaryMetricCardsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card) => {
        const IconComponent = ICON_MAP[card.iconName] || Layers;
        const isPositive = card.trendDirection === "up";

        return (
          <div
            key={card.id}
            className="p-5 bg-white border border-slate-200/80 rounded-2xl shadow-sm hover:shadow-md hover:border-indigo-200/80 transition-all duration-200 flex flex-col justify-between"
          >
            {/* Top row: Value & Category Icon */}
            <div className="flex items-start justify-between gap-3">
              <div>
                <h4 className="text-xl md:text-2xl font-bold tracking-tight text-slate-900">
                  {card.value}
                </h4>
                <span className="text-xs font-medium text-slate-500 mt-0.5 block">
                  {card.title}
                </span>
              </div>

              {/* Icon Badge */}
              <div
                className={cn(
                  "flex items-center justify-center w-10 h-10 rounded-xl shrink-0",
                  card.iconBgColor
                )}
              >
                <IconComponent className={cn("w-5 h-5", card.iconColor)} />
              </div>
            </div>

            {/* Bottom row: Trend % and 'View All' link */}
            <div className="flex items-center justify-between pt-4 mt-2 border-t border-slate-100 text-xs">
              <span
                className={cn(
                  "font-medium",
                  isPositive ? "text-emerald-600" : "text-rose-500"
                )}
              >
                {card.changeText}
              </span>

              <Link
                href={`/reports/${card.id}`}
                className="font-medium text-slate-600 hover:text-slate-900 underline underline-offset-2 transition-colors"
              >
                {card.linkText}
              </Link>
            </div>
          </div>
        );
      })}
    </div>
  );
}
