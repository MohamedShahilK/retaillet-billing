/**
 * @fileoverview Stock Valuation Summary Card for Retaillet Inventory
 * @module components/inventory/StockValuationCard
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI Standards v1.2.0 (STANDARDS.md)
 * - Real-time inventory valuation summary:
 *   - Total Units on Hand
 *   - Total Cost Value
 *   - Potential Retail Value
 *   - Expected Gross Margin ($ and %)
 * - Department/Category asset distribution breakdown
 * - Fully responsive across mobile, tablet, desktop viewports
 *
 * @author Senior Inventory & Stock Ledger Engineer
 */

"use client";

import React, { useState } from "react";
import {
  DollarSign,
  Boxes,
  TrendingUp,
  Percent,
  ChevronDown,
  ChevronUp,
  PieChart,
  ShieldAlert,
  Layers,
} from "lucide-react";
import { StockValuation } from "@/types/inventory-management";
import { formatCurrency, formatCompact, cn } from "@/lib/utils";

export interface StockValuationCardProps {
  /** Real-time stock valuation data object */
  valuation: StockValuation;
  /** Optional custom class name */
  className?: string;
}

/**
 * Stock Valuation Summary Component
 * Displays asset capitalization, potential retail returns, and category exposure.
 */
export function StockValuationCard({
  valuation,
  className,
}: StockValuationCardProps) {
  const [showCategoryBreakdown, setShowCategoryBreakdown] = useState(false);

  return (
    <div
      className={cn(
        "bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden transition-all duration-200",
        className
      )}
    >
      {/* Top Header Strip */}
      <div className="p-5 md:p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-slate-50/60 to-white">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-orange-500/10 flex items-center justify-center text-orange-600 shrink-0">
            <DollarSign className="w-5 h-5 stroke-[2.5]" />
          </div>
          <div>
            <h2 className="text-base md:text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2">
              Real-Time Inventory Asset Valuation
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                Audited
              </span>
            </h2>
            <p className="text-xs text-slate-500">
              Aggregated across all warehouses and {valuation.activeSkuCount} active catalog SKUs
            </p>
          </div>
        </div>

        {/* Breakdown Toggle */}
        <button
          onClick={() => setShowCategoryBreakdown(!showCategoryBreakdown)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200/80 transition-colors cursor-pointer self-start sm:self-auto"
          aria-expanded={showCategoryBreakdown}
        >
          <PieChart className="w-3.5 h-3.5 text-slate-500" />
          <span>Category Breakdown</span>
          {showCategoryBreakdown ? (
            <ChevronUp className="w-3.5 h-3.5 ml-0.5" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5 ml-0.5" />
          )}
        </button>
      </div>

      {/* 4 Primary KPI Quadrants */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-100 bg-white">
        {/* Metric 1: Total Units On Hand */}
        <div className="p-5 md:p-6 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Total Units on Hand</span>
            <div className="w-7 h-7 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600">
              <Boxes className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
              {valuation.totalUnitsOnHand.toLocaleString()}
            </span>
            <span className="text-xs font-semibold text-slate-500">units</span>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-500">Stock health:</span>
            {valuation.lowStockCount > 0 ? (
              <span className="inline-flex items-center gap-1 text-amber-600 font-semibold">
                <ShieldAlert className="w-3 h-3" />
                {valuation.lowStockCount} SKUs low
              </span>
            ) : (
              <span className="text-emerald-600 font-semibold">Optimal</span>
            )}
          </div>
        </div>

        {/* Metric 2: Total Cost Valuation */}
        <div className="p-5 md:p-6 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Total Cost Value (FIFO)</span>
            <div className="w-7 h-7 rounded-lg bg-teal-50 flex items-center justify-center text-teal-600">
              <DollarSign className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
              {formatCurrency(valuation.totalCostValue, false)}
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Book cost invested in physical on-hand stock
          </p>
        </div>

        {/* Metric 3: Potential Retail Value */}
        <div className="p-5 md:p-6 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Potential Retail Value</span>
            <div className="w-7 h-7 rounded-lg bg-orange-50 flex items-center justify-center text-orange-600">
              <TrendingUp className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight text-orange-600">
              {formatCurrency(valuation.potentialRetailValue, false)}
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Projected turnover at current price list
          </p>
        </div>

        {/* Metric 4: Expected Margin */}
        <div className="p-5 md:p-6 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Expected Gross Margin</span>
            <div className="w-7 h-7 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-600">
              <Percent className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl md:text-3xl font-extrabold text-emerald-600 tracking-tight">
              {formatCurrency(valuation.expectedMargin, false)}
            </span>
            <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
              {valuation.expectedMarginPercentage}%
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Pre-tax expected gross profit yield
          </p>
        </div>
      </div>

      {/* Category Breakdown Drawer (Collapsible) */}
      {showCategoryBreakdown && (
        <div className="p-5 md:p-6 border-t border-slate-100 bg-slate-50/50 space-y-4 animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-slate-500" />
              Category Asset Distribution & Margin Spread
            </h3>
            <span className="text-xs text-slate-500">
              {valuation.categoryBreakdown.length} Categories
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {valuation.categoryBreakdown.map((cat) => (
              <div
                key={cat.category}
                className="p-3.5 rounded-xl bg-white border border-slate-200/80 shadow-2xs space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-slate-900">
                    {cat.category}
                  </span>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                    {cat.unitsOnHand.toLocaleString()} units
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>Cost: {formatCurrency(cat.costValue)}</span>
                  <span>Retail: {formatCurrency(cat.retailValue)}</span>
                </div>

                {/* Progress bar visual for margin spread */}
                <div className="space-y-1">
                  <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden flex">
                    <div
                      className="bg-orange-500 h-1.5"
                      style={{
                        width: `${Math.min(
                          (cat.costValue / (cat.retailValue || 1)) * 100,
                          100
                        )}%`,
                      }}
                      title="Cost Portion"
                    />
                    <div
                      className="bg-emerald-500 h-1.5"
                      style={{
                        width: `${Math.min(
                          (cat.retailValue - cat.costValue > 0
                            ? (cat.retailValue - cat.costValue) /
                              (cat.retailValue || 1)
                            : 0) * 100,
                          100
                        )}%`,
                      }}
                      title="Margin Portion"
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-medium">
                    <span className="text-slate-400">Yield</span>
                    <span className="text-emerald-600 font-bold">
                      {cat.marginPercentage}% Gross Margin
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
