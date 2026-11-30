/**
 * @fileoverview Sales & Purchase Analytics Chart Component
 * @module components/dashboard/SalesPurchaseChart
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI Standards v1.0 (STANDARDS.md)
 * - Exact matching of the Retaillet reference chart (12 months, stacked bars, filter pills)
 * - Interactive hover states, time filters, and responsive SVG scaling
 *
 * @author Senior Development Team
 */

"use client";

import React, { useState } from "react";
import { ShoppingCart } from "lucide-react";
import { cn } from "@/lib/utils";
import { MonthlySalesPurchase } from "@/types/dashboard";

export interface SalesPurchaseChartProps {
  /** 12-month data array */
  data: MonthlySalesPurchase[];
}

const TIME_RANGES = ["1D", "1W", "1M", "3M", "6M", "1Y"] as const;

/**
 * Sales & Purchase Chart Card
 * Renders interactive paired stacked bars with responsive height and time range filters.
 */
export function SalesPurchaseChart({ data }: SalesPurchaseChartProps) {
  const [activeRange, setActiveRange] = useState<string>("1Y");
  const [hoveredMonth, setHoveredMonth] = useState<MonthlySalesPurchase | null>(null);

  // Maximum scale reference for bar height calculations
  const MAX_VALUE = 60; // 60K

  return (
    <div className="p-5 md:p-6 bg-white border border-slate-200/80 rounded-2xl shadow-2xs flex flex-col justify-between">
      {/* Top Header: Title & Time Range Filter Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-orange-50 text-orange-500">
            <ShoppingCart className="w-4 h-4" />
          </div>
          <h3 className="font-bold text-slate-800 text-base">Sales & Purchase</h3>
        </div>

        {/* Time Filter Pills */}
        <div className="flex items-center gap-1 p-1 bg-slate-50 border border-slate-200/60 rounded-xl self-start sm:self-auto">
          {TIME_RANGES.map((range) => {
            const isActive = activeRange === range;
            return (
              <button
                key={range}
                onClick={() => setActiveRange(range)}
                className={cn(
                  "px-2.5 py-1 text-xs font-semibold rounded-lg transition-all cursor-pointer",
                  isActive
                    ? "bg-orange-500 text-white shadow-xs"
                    : "text-slate-500 hover:text-slate-900 hover:bg-slate-200/50"
                )}
              >
                {range}
              </button>
            );
          })}
        </div>
      </div>

      {/* Metric Summaries & Legend */}
      <div className="flex items-center gap-8 py-4">
        {/* Total Purchase Indicator */}
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-[#FFD7BE]" />
          <div>
            <span className="text-xs text-slate-400 block font-medium">Total Purchase</span>
            <span className="text-lg font-bold text-slate-800">49K</span>
          </div>
        </div>

        {/* Total Sales Indicator */}
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-[#F97316]" />
          <div>
            <span className="text-xs text-slate-400 block font-medium">Total Sales</span>
            <span className="text-lg font-bold text-slate-800">38K</span>
          </div>
        </div>
      </div>

      {/* Bar Chart Visualization with Gridlines */}
      <div className="relative pt-6 pb-2">
        {/* Tooltip Overlay */}
        {hoveredMonth && (
          <div className="absolute top-0 right-4 px-3 py-1.5 bg-slate-900 text-white text-xs rounded-lg shadow-lg z-10 animate-in fade-in duration-150">
            <span className="font-bold text-orange-400">{hoveredMonth.month}: </span>
            <span>Sales ${hoveredMonth.sales}K &bull; Purchase ${hoveredMonth.purchases}K</span>
          </div>
        )}

        <div className="flex h-56">
          {/* Y-Axis Labels */}
          <div className="flex flex-col justify-between pr-3 text-right text-[11px] font-medium text-slate-400 select-none pb-6">
            <span>60K</span>
            <span>50K</span>
            <span>40K</span>
            <span>30K</span>
            <span>20K</span>
            <span>10K</span>
            <span>0</span>
          </div>

          {/* Chart Plotting Area with Bars */}
          <div className="relative flex-1 flex items-end justify-between gap-1 sm:gap-2 border-b border-slate-200 pb-2">
            {/* Horizontal Gridlines */}
            <div className="absolute inset-0 flex flex-col justify-between pointer-events-none pb-6">
              {[0, 1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="w-full border-t border-dashed border-slate-100" />
              ))}
            </div>

            {/* Monthly Column Bars or Empty State */}
            {data.length === 0 ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-400 pb-6">
                <span className="text-xs font-medium">No sales or purchase records in this period</span>
              </div>
            ) : (
              data.map((item) => {
                const purchaseHeightPercent = Math.min((item.purchases / MAX_VALUE) * 100, 100);
                const salesHeightPercent = Math.min((item.sales / MAX_VALUE) * 100, 100);

                return (
                  <div
                    key={item.month}
                    className="relative flex-1 flex flex-col items-center h-full justify-end group cursor-pointer"
                    onMouseEnter={() => setHoveredMonth(item)}
                    onMouseLeave={() => setHoveredMonth(null)}
                  >
                    {/* Stacked / Overlay Bar Container */}
                    <div className="relative w-full max-w-[28px] h-full flex items-end justify-center">
                      {/* Background Bar: Purchase (Light Peach) */}
                      <div
                        style={{ height: `${purchaseHeightPercent}%` }}
                        className="w-full bg-[#FFD7BE]/80 rounded-t-lg transition-all duration-300 group-hover:bg-[#FFD7BE]"
                      />

                      {/* Foreground Bar: Sales (Vibrant Orange) */}
                      <div
                        style={{ height: `${salesHeightPercent}%` }}
                        className="absolute bottom-0 w-full bg-[#F97316] rounded-t-lg transition-all duration-300 group-hover:bg-orange-600 shadow-2xs"
                      />
                    </div>

                    {/* X-Axis Month Label */}
                    <span className="mt-2 text-[11px] font-medium text-slate-400 group-hover:text-slate-800 transition-colors">
                      {item.month}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
