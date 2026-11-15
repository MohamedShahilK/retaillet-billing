/**
 * @fileoverview Customers Retention & Growth Overview Card
 * @module components/dashboard/CustomerOverviewCard
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI Standards v1.0 (STANDARDS.md)
 * - Dual-ring SVG circular progress gauge representing new vs returning customers
 * - Exact KPI stats matching Retaillet reference
 *
 * @author Senior Development Team
 */

"use client";

import React, { useState } from "react";
import { Calendar, ChevronDown, ArrowUpRight } from "lucide-react";
import { CustomerOverviewData } from "@/types/dashboard";

export interface CustomerOverviewCardProps {
  /** Customer retention numbers and percentages */
  data: CustomerOverviewData;
}

/**
 * Customers Overview Card Component
 */
export function CustomerOverviewCard({ data }: CustomerOverviewCardProps) {
  const [selectedRange, setSelectedRange] = useState("Today");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const RANGES = ["Today", "This Week", "This Month", "This Year"];

  // SVG circular gauge geometry
  const size = 120;
  const strokeWidth = 10;
  const center = size / 2;

  // Outer ring (First Time - Teal)
  const outerRadius = center - strokeWidth / 2;
  const outerCircumference = 2 * Math.PI * outerRadius;
  const outerOffset = outerCircumference - (data.firstTimePercent / 100) * outerCircumference;

  // Inner ring (Returning - Orange)
  const innerRadius = outerRadius - strokeWidth - 4;
  const innerCircumference = 2 * Math.PI * innerRadius;
  const innerOffset = innerCircumference - (data.returningPercent / 100) * innerCircumference;

  return (
    <div className="p-5 md:p-6 bg-white border border-slate-200/80 rounded-2xl shadow-2xs flex flex-col justify-between relative">
      {/* Header & Date Range Dropdown */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
        <h3 className="font-bold text-slate-800 text-base">Customers Overview</h3>

        <div className="relative">
          <button
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-slate-600 bg-slate-50 hover:bg-slate-100 border border-slate-200/80 rounded-lg transition-colors cursor-pointer"
          >
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <span>{selectedRange}</span>
            <ChevronDown className="w-3 h-3 text-slate-400" />
          </button>

          {isDropdownOpen && (
            <div className="absolute right-0 mt-1 w-32 bg-white border border-slate-200 rounded-xl shadow-lg py-1 z-30 animate-in fade-in zoom-in-95 duration-100">
              {RANGES.map((r) => (
                <button
                  key={r}
                  onClick={() => {
                    setSelectedRange(r);
                    setIsDropdownOpen(false);
                  }}
                  className="w-full text-left px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  {r}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Body: Donut Gauge + Metric Insights */}
      <div className="flex items-center justify-around py-4 gap-4">
        {/* Dual Ring Radial Gauge */}
        <div className="relative flex items-center justify-center shrink-0">
          <svg width={size} height={size} className="transform -rotate-90">
            {/* Outer track */}
            <circle
              cx={center}
              cy={center}
              r={outerRadius}
              stroke="#E2E8F0"
              strokeWidth={strokeWidth}
              fill="transparent"
            />
            {/* Outer fill (Teal) */}
            <circle
              cx={center}
              cy={center}
              r={outerRadius}
              stroke="#0D9488"
              strokeWidth={strokeWidth}
              fill="transparent"
              strokeDasharray={outerCircumference}
              strokeDashoffset={outerOffset}
              strokeLinecap="round"
              className="transition-all duration-700 ease-out"
            />

            {/* Inner track */}
            <circle
              cx={center}
              cy={center}
              r={innerRadius}
              stroke="#FED7AA"
              strokeWidth={strokeWidth}
              fill="transparent"
            />
            {/* Inner fill (Orange) */}
            <circle
              cx={center}
              cy={center}
              r={innerRadius}
              stroke="#F97316"
              strokeWidth={strokeWidth}
              fill="transparent"
              strokeDasharray={innerCircumference}
              strokeDashoffset={innerOffset}
              strokeLinecap="round"
              className="transition-all duration-700 ease-out"
            />
          </svg>
        </div>

        {/* Legend & Trend Badges */}
        <div className="space-y-4">
          {/* First Time Customers */}
          <div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-400">
              <span className="w-2 h-2 rounded-full bg-[#0D9488]" />
              <span>First Time</span>
            </div>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-xl font-bold text-slate-800">
                {data.firstTimeCount}
              </span>
              <span className="inline-flex items-center text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded-md">
                <ArrowUpRight className="w-2.5 h-2.5" />
                {data.firstTimeTrend}
              </span>
            </div>
          </div>

          {/* Return Customers */}
          <div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-400">
              <span className="w-2 h-2 rounded-full bg-[#F97316]" />
              <span>Return</span>
            </div>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-xl font-bold text-slate-800">
                {data.returningCount}
              </span>
              <span className="inline-flex items-center text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded-md">
                <ArrowUpRight className="w-2.5 h-2.5" />
                {data.returningTrend}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
