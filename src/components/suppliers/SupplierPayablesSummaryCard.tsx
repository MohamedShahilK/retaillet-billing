/**
 * @fileoverview Supplier Accounts Payable KPI Summary Widget
 * @module components/suppliers/SupplierPayablesSummaryCard
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI Standards v1.2.0 (STANDARDS.md)
 * - Highlights total accounts payable liability, overdue settlements,
 *   upcoming 7-day payment commitments, and lifetime procurement volume.
 * - Fully responsive across mobile, tablet, and desktop tiers (1 -> 2 -> 4 columns).
 *
 * @author Senior Development Team
 */

"use client";

import React from "react";
import {
  DollarSign,
  AlertTriangle,
  Clock,
  TrendingUp,
  Truck,
  ArrowUpRight,
  ShieldAlert,
} from "lucide-react";
import { SupplierPayablesSummary } from "@/types/supplier-management";
import { formatCurrency, cn } from "@/lib/utils";

/**
 * Props definition for SupplierPayablesSummaryCard
 */
export interface SupplierPayablesSummaryCardProps {
  /** Aggregated AP financial metrics */
  summary: SupplierPayablesSummary;
  /** Optional filter callback when clicking on an alert card */
  onSelectFilter?: (filterType: "all" | "pending" | "overdue" | "dueSoon") => void;
  /** Current active filter highlight */
  activeFilter?: string;
}

/**
 * Supplier Accounts Payable Summary Widget
 * Displays executive-level procurement spend and liabilities.
 */
export function SupplierPayablesSummaryCard({
  summary,
  onSelectFilter,
  activeFilter,
}: SupplierPayablesSummaryCardProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      {/* 1. Total Accounts Payable */}
      <div
        onClick={() => onSelectFilter?.("pending")}
        className={cn(
          "relative overflow-hidden rounded-xl border p-5 bg-white shadow-xs transition-all duration-200",
          onSelectFilter ? "cursor-pointer hover:shadow-md hover:border-orange-300" : "",
          activeFilter === "pending" ? "ring-2 ring-orange-500 border-orange-500 bg-orange-50/20" : "border-slate-200"
        )}
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold tracking-wider uppercase text-slate-500">
            Total Accounts Payable
          </span>
          <div className="w-10 h-10 rounded-lg bg-orange-50 text-orange-600 flex items-center justify-center">
            <DollarSign className="w-5 h-5" />
          </div>
        </div>
        <div className="mt-3">
          <div className="text-2xl lg:text-3xl font-bold tracking-tight text-slate-900">
            {formatCurrency(summary.totalPayables)}
          </div>
          <p className="mt-1 flex items-center text-xs text-slate-500">
            <span className="inline-block w-2 h-2 rounded-full bg-orange-500 mr-1.5" />
            Current outstanding liabilities owed
          </p>
        </div>
      </div>

      {/* 2. Overdue Payables */}
      <div
        onClick={() => onSelectFilter?.("overdue")}
        className={cn(
          "relative overflow-hidden rounded-xl border p-5 bg-white shadow-xs transition-all duration-200",
          onSelectFilter ? "cursor-pointer hover:shadow-md hover:border-rose-300" : "",
          activeFilter === "overdue" ? "ring-2 ring-rose-500 border-rose-500 bg-rose-50/20" : "border-slate-200"
        )}
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold tracking-wider uppercase text-rose-600 flex items-center gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5" />
            Overdue Payables
          </span>
          <div className="w-10 h-10 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>
        <div className="mt-3">
          <div className="text-2xl lg:text-3xl font-bold tracking-tight text-rose-600">
            {formatCurrency(summary.overduePayables)}
          </div>
          <p className="mt-1 text-xs text-rose-500 font-medium flex items-center gap-1">
            Immediate settlement required
          </p>
        </div>
      </div>

      {/* 3. Due in 7 Days */}
      <div
        onClick={() => onSelectFilter?.("dueSoon")}
        className={cn(
          "relative overflow-hidden rounded-xl border p-5 bg-white shadow-xs transition-all duration-200",
          onSelectFilter ? "cursor-pointer hover:shadow-md hover:border-amber-300" : "",
          activeFilter === "dueSoon" ? "ring-2 ring-amber-500 border-amber-500 bg-amber-50/20" : "border-slate-200"
        )}
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold tracking-wider uppercase text-slate-500">
            Due in 7 Days
          </span>
          <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
        </div>
        <div className="mt-3">
          <div className="text-2xl lg:text-3xl font-bold tracking-tight text-slate-900">
            {formatCurrency(summary.dueIn7Days)}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Upcoming invoice maturity window
          </p>
        </div>
      </div>

      {/* 4. Lifetime Procurement Spend */}
      <div
        onClick={() => onSelectFilter?.("all")}
        className={cn(
          "relative overflow-hidden rounded-xl border p-5 bg-white shadow-xs transition-all duration-200",
          onSelectFilter ? "cursor-pointer hover:shadow-md hover:border-emerald-300" : "",
          activeFilter === "all" ? "ring-2 ring-emerald-500 border-emerald-500 bg-emerald-50/20" : "border-slate-200"
        )}
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold tracking-wider uppercase text-slate-500">
            Lifetime Procurement
          </span>
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Truck className="w-5 h-5" />
          </div>
        </div>
        <div className="mt-3">
          <div className="text-2xl lg:text-3xl font-bold tracking-tight text-slate-900">
            {formatCurrency(summary.lifetimePurchases)}
          </div>
          <p className="mt-1 text-xs text-emerald-600 font-medium flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5 inline" />
            {summary.activeSuppliersCount} Active of {summary.totalSuppliersCount} Vendors
          </p>
        </div>
      </div>
    </div>
  );
}
