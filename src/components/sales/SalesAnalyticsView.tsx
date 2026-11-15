/**
 * @fileoverview Sales History & Analytics View
 * @module components/sales/SalesAnalyticsView
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI Standards v1.2.0 (STANDARDS.md)
 * - Visual analytics: Average Order Value (AOV), conversion rates, top selling categories,
 *   channel distribution, and recent sales trends.
 * - High-contrast metrics and responsive grid matching the Retaillet design language.
 *
 * @author Senior Development Team
 */

"use client";

import React from "react";
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  ShoppingBag,
  Percent,
  RotateCcw,
  BarChart3,
  PieChart,
  ArrowUpRight,
  Layers,
  Award,
  Truck,
  Store,
  Calendar,
} from "lucide-react";
import { SalesMetrics } from "@/types/sales-management";
import { formatCurrency, formatCompact, cn } from "@/lib/utils";

export interface SalesAnalyticsViewProps {
  /** Aggregated sales metrics */
  metrics: SalesMetrics;
}

/**
 * Sales Analytics View Component
 */
export function SalesAnalyticsView({ metrics }: SalesAnalyticsViewProps) {
  return (
    <div className="space-y-6">
      {/* --- Top Analytics Summary Cards --- */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Sales Volume */}
        <div className="p-5 bg-white rounded-2xl border border-slate-200/90 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Total Sales Volume
            </span>
            <div className="w-8 h-8 rounded-lg bg-orange-50 text-orange-600 flex items-center justify-center">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-2xl font-bold text-slate-900 tracking-tight">
              {formatCurrency(metrics.totalSalesVolume)}
            </div>
            <div className="flex items-center gap-1.5 mt-1 text-xs text-emerald-600 font-semibold">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>+18.4% vs last period</span>
            </div>
          </div>
        </div>

        {/* Average Order Value (AOV) */}
        <div className="p-5 bg-white rounded-2xl border border-slate-200/90 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Average Order Value
            </span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <BarChart3 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-2xl font-bold text-slate-900 tracking-tight">
              {formatCurrency(metrics.averageOrderValue, true)}
            </div>
            <div className="flex items-center gap-1.5 mt-1 text-xs text-emerald-600 font-semibold">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>+6.2% basket growth</span>
            </div>
          </div>
        </div>

        {/* Order-to-Invoice Conversion Rate */}
        <div className="p-5 bg-white rounded-2xl border border-slate-200/90 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Conversion to Invoice
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Percent className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-2xl font-bold text-slate-900 tracking-tight">
              {metrics.orderToInvoiceConversionRate}%
            </div>
            <div className="flex items-center gap-1.5 mt-1 text-xs text-emerald-600 font-semibold">
              <Award className="w-3.5 h-3.5" />
              <span>{metrics.completedOrdersCount} orders invoiced</span>
            </div>
          </div>
        </div>

        {/* Return Rate & Amount */}
        <div className="p-5 bg-white rounded-2xl border border-slate-200/90 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Sales Returns Settled
            </span>
            <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
              <RotateCcw className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-2xl font-bold text-slate-900 tracking-tight">
              {formatCurrency(metrics.totalReturnsAmount)}
            </div>
            <div className="flex items-center gap-1.5 mt-1 text-xs text-slate-500 font-medium">
              <span>{metrics.returnedOrdersCount} total return vouchers</span>
            </div>
          </div>
        </div>
      </div>

      {/* --- Middle Analytics Grid: Category Breakdown & Channel Split --- */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Top Selling Categories (2 Columns) */}
        <div className="lg:col-span-2 p-6 bg-white rounded-2xl border border-slate-200/90 shadow-xs space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">Top Selling Product Categories</h3>
              <p className="text-xs text-slate-500">
                Revenue contribution, unit volume, and category market share
              </p>
            </div>
            <span className="text-xs font-semibold text-orange-600 bg-orange-50 px-2.5 py-1 rounded-lg border border-orange-200/60">
              Active Fiscal Period
            </span>
          </div>

          <div className="space-y-4">
            {metrics.topSellingCategories.map((cat, idx) => (
              <div key={idx} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-800">{cat.category}</span>
                    <span className="text-slate-400 font-medium">
                      ({formatCompact(cat.units)} units sold)
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-slate-900">
                      {formatCurrency(cat.sales)}
                    </span>
                    <span className="font-mono font-semibold text-slate-500 min-w-[32px] text-right">
                      {cat.percentage}%
                    </span>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={cn("h-full rounded-full transition-all duration-500", cat.color)}
                    style={{ width: `${cat.percentage}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Order Channel Distribution (1 Column) */}
        <div className="p-6 bg-white rounded-2xl border border-slate-200/90 shadow-xs space-y-4 flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">Channel Mix</h3>
            <p className="text-xs text-slate-500">Order origination breakdown</p>
          </div>

          <div className="space-y-3">
            {/* Walk-in POS */}
            <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200/60">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-orange-100 text-orange-700 rounded-lg">
                  <Store className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-800">Walk-in POS Billing</div>
                  <div className="text-[10px] text-slate-400">Direct counter sales</div>
                </div>
              </div>
              <span className="text-xs font-bold text-slate-900 font-mono">52%</span>
            </div>

            {/* Advance Bookings */}
            <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200/60">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-amber-100 text-amber-700 rounded-lg">
                  <Calendar className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-800">Advance Bookings</div>
                  <div className="text-[10px] text-slate-400">Scheduled fulfillment</div>
                </div>
              </div>
              <span className="text-xs font-bold text-slate-900 font-mono">24%</span>
            </div>

            {/* Online Delivery */}
            <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200/60">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-sky-100 text-sky-700 rounded-lg">
                  <Truck className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-800">Online & Courier</div>
                  <div className="text-[10px] text-slate-400">Doorstep delivery</div>
                </div>
              </div>
              <span className="text-xs font-bold text-slate-900 font-mono">16%</span>
            </div>

            {/* B2B Wholesale */}
            <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200/60">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-indigo-100 text-indigo-700 rounded-lg">
                  <Layers className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-800">B2B Wholesale</div>
                  <div className="text-[10px] text-slate-400">Commercial bulk orders</div>
                </div>
              </div>
              <span className="text-xs font-bold text-slate-900 font-mono">8%</span>
            </div>
          </div>

          <div className="p-3 bg-orange-50/70 border border-orange-200/60 rounded-xl text-xs text-orange-900 font-medium">
            Advance bookings have grown by <span className="font-bold">+34%</span> this month.
          </div>
        </div>
      </div>

      {/* --- Recent 7-Day Performance Trend --- */}
      <div className="p-6 bg-white rounded-2xl border border-slate-200/90 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">Recent 7-Day Performance Trend</h3>
            <p className="text-xs text-slate-500">Daily revenue, orders placed, and average cart size</p>
          </div>
          <span className="text-xs text-slate-400">Last updated: Today, 11:30 AM</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {metrics.recentTrend.map((day, idx) => (
            <div
              key={idx}
              className="p-3 bg-slate-50 hover:bg-orange-50/40 rounded-xl border border-slate-200/80 transition-all flex flex-col justify-between space-y-2 group"
            >
              <div className="text-xs font-bold text-slate-600 group-hover:text-orange-600">
                {day.date.split(",")[0]}
              </div>
              <div>
                <div className="text-sm font-bold text-slate-900">
                  {formatCurrency(day.sales)}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  {day.orders} orders • AOV {formatCurrency(day.averageValue)}
                </div>
              </div>
              <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                <div
                  className="bg-orange-500 h-full rounded-full transition-all"
                  style={{ width: `${Math.min(100, (day.sales / 35000) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
