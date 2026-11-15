/**
 * @fileoverview Outstanding Dues & Aging Debt Analytics Card
 * @module components/customers/OutstandingDuesCard
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI Standards v1.2.0 (STANDARDS.md)
 * - Highlights total accounts receivable, debt aging tiers (0-30, 31-60, 61-90, 90+ days),
 *   and top overdue debtor accounts.
 * - Responsive layout across mobile, tablet, and desktop views.
 *
 * @author Senior Development Team
 */

"use client";

import React from "react";
import {
  AlertTriangle,
  Clock,
  ArrowUpRight,
  ShieldAlert,
  Wallet,
  TrendingUp,
} from "lucide-react";
import { Customer, OutstandingDuesSummary } from "@/types/customer-management";
import { cn, formatCurrency } from "@/lib/utils";

/**
 * Props for OutstandingDuesCard
 */
export interface OutstandingDuesCardProps {
  /** Aggregated aging dues summary */
  summary: OutstandingDuesSummary;
  /** List of all customers to extract top debtors */
  customers: Customer[];
  /** Callback when user clicks to record payment on a debtor */
  onRecordPayment?: (customer: Customer) => void;
  /** Callback when user selects a customer to inspect profile */
  onSelectCustomer?: (customer: Customer) => void;
}

/**
 * Outstanding Dues and Accounts Receivable Aging Analytics Widget
 */
export function OutstandingDuesCard({
  summary,
  customers,
  onRecordPayment,
  onSelectCustomer,
}: OutstandingDuesCardProps) {
  // Top 4 debtor customers sorted by descending outstanding balance
  const topDebtors = [...customers]
    .filter((c) => c.outstandingBalance > 0)
    .sort((a, b) => b.outstandingBalance - a.outstandingBalance)
    .slice(0, 4);

  const totalDues = summary.totalReceivables || 1; // prevent divide-by-zero
  const pCurrent = Math.round((summary.agingBuckets.current / totalDues) * 100);
  const p3060 = Math.round((summary.agingBuckets.aging30to60 / totalDues) * 100);
  const p6090 = Math.round((summary.agingBuckets.aging60to90 / totalDues) * 100);
  const p90Plus = Math.max(0, 100 - (pCurrent + p3060 + p6090));

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 lg:p-6 transition-all hover:shadow-sm">
      {/* Header with Title & Overdue Warning Pill */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0 border border-rose-100">
            <Wallet className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 tracking-tight">
              Accounts Receivable & Aging Debt Ledger
            </h3>
            <p className="text-xs text-slate-500">
              Credit exposure tracking across {summary.customersWithDuesCount} customer accounts
            </p>
          </div>
        </div>

        {summary.overdueCount > 0 && (
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
            <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
            <span>{summary.overdueCount} Accounts Require Follow-up</span>
          </div>
        )}
      </div>

      {/* Main Grid: Total Receivables & Aging Debt Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-5">
        {/* Left Column: Big Highlight Metric */}
        <div className="lg:col-span-4 flex flex-col justify-between p-4 rounded-xl bg-slate-50 border border-slate-200/70">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Total Unpaid Dues
              </span>
              <span className="text-xs font-medium text-amber-600 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                Active Book
              </span>
            </div>
            <div className="mt-2 text-3xl font-extrabold text-slate-900 tracking-tight">
              {formatCurrency(summary.totalReceivables, true)}
            </div>
            <p className="mt-1 text-xs text-slate-500 leading-relaxed">
              Net balance currently receivable across registered retail and commercial wholesale lines.
            </p>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-200/80 flex items-center justify-between text-xs">
            <span className="text-slate-500 flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
              Healthy Credit Ratio
            </span>
            <span className="font-semibold text-slate-700">82.4% on terms</span>
          </div>
        </div>

        {/* Right Column: Aging Breakdown Progress and Buckets */}
        <div className="lg:col-span-8 flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-700">
                Aging Debt Schedule (Days Past Due)
              </span>
              <span className="text-[11px] text-slate-400">Aging Risk Profile</span>
            </div>

            {/* Segmented Color Progress Bar */}
            <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden flex">
              <div
                style={{ width: `${pCurrent}%` }}
                className="bg-emerald-500 transition-all duration-500 hover:opacity-90"
                title={`0-30 Days: ${formatCurrency(summary.agingBuckets.current)} (${pCurrent}%)`}
              />
              <div
                style={{ width: `${p3060}%` }}
                className="bg-amber-400 transition-all duration-500 hover:opacity-90"
                title={`31-60 Days: ${formatCurrency(summary.agingBuckets.aging30to60)} (${p3060}%)`}
              />
              <div
                style={{ width: `${p6090}%` }}
                className="bg-orange-500 transition-all duration-500 hover:opacity-90"
                title={`61-90 Days: ${formatCurrency(summary.agingBuckets.aging60to90)} (${p6090}%)`}
              />
              <div
                style={{ width: `${p90Plus}%` }}
                className="bg-rose-500 transition-all duration-500 hover:opacity-90"
                title={`90+ Days: ${formatCurrency(summary.agingBuckets.aging90Plus)} (${p90Plus}%)`}
              />
            </div>
          </div>

          {/* 4 Aging Detail Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {/* 0-30 Days */}
            <div className="p-3 rounded-xl bg-emerald-50/60 border border-emerald-200/80">
              <div className="flex items-center gap-1.5 text-emerald-800 text-xs font-semibold">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                0 - 30 Days
              </div>
              <div className="mt-1 text-sm font-bold text-slate-900">
                {formatCurrency(summary.agingBuckets.current)}
              </div>
              <div className="text-[11px] text-emerald-700 font-medium mt-0.5">
                Current ({pCurrent}%)
              </div>
            </div>

            {/* 31-60 Days */}
            <div className="p-3 rounded-xl bg-amber-50/60 border border-amber-200/80">
              <div className="flex items-center gap-1.5 text-amber-800 text-xs font-semibold">
                <span className="w-2 h-2 rounded-full bg-amber-400" />
                31 - 60 Days
              </div>
              <div className="mt-1 text-sm font-bold text-slate-900">
                {formatCurrency(summary.agingBuckets.aging30to60)}
              </div>
              <div className="text-[11px] text-amber-700 font-medium mt-0.5">
                Watchlist ({p3060}%)
              </div>
            </div>

            {/* 61-90 Days */}
            <div className="p-3 rounded-xl bg-orange-50/60 border border-orange-200/80">
              <div className="flex items-center gap-1.5 text-orange-800 text-xs font-semibold">
                <span className="w-2 h-2 rounded-full bg-orange-500" />
                61 - 90 Days
              </div>
              <div className="mt-1 text-sm font-bold text-slate-900">
                {formatCurrency(summary.agingBuckets.aging60to90)}
              </div>
              <div className="text-[11px] text-orange-700 font-medium mt-0.5">
                Overdue ({p6090}%)
              </div>
            </div>

            {/* 90+ Days */}
            <div className="p-3 rounded-xl bg-rose-50/60 border border-rose-200/80">
              <div className="flex items-center gap-1.5 text-rose-800 text-xs font-semibold">
                <span className="w-2 h-2 rounded-full bg-rose-500" />
                90+ Days
              </div>
              <div className="mt-1 text-sm font-bold text-slate-900">
                {formatCurrency(summary.agingBuckets.aging90Plus)}
              </div>
              <div className="text-[11px] text-rose-700 font-medium mt-0.5">
                Critical ({p90Plus}%)
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Top Overdue Accounts Strip */}
      {topDebtors.length > 0 && (
        <div className="mt-6 pt-5 border-t border-slate-100">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-orange-500" />
              Highest Outstanding Receivables
            </span>
            <span className="text-xs text-slate-400">Click to collect or view profile</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {topDebtors.map((debtor) => {
              const isOverLimit =
                debtor.creditLimit > 0 && debtor.outstandingBalance > debtor.creditLimit;

              return (
                <div
                  key={debtor.id}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-50/80 hover:bg-slate-100/90 border border-slate-200/60 transition-all group"
                >
                  <div
                    onClick={() => onSelectCustomer?.(debtor)}
                    className="min-w-0 cursor-pointer flex-1 mr-2"
                  >
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold text-xs text-slate-900 truncate group-hover:text-orange-600 transition-colors">
                        {debtor.name}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 truncate flex items-center gap-1 mt-0.5">
                      <span>{debtor.customerType}</span>
                      <span>•</span>
                      <span className="font-bold text-rose-600">
                        {formatCurrency(debtor.outstandingBalance)}
                      </span>
                    </div>
                    {isOverLimit && (
                      <span className="text-[10px] text-rose-600 font-medium">
                        Exceeds credit limit
                      </span>
                    )}
                  </div>

                  {onRecordPayment && (
                    <button
                      onClick={() => onRecordPayment(debtor)}
                      className="px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-orange-500 hover:bg-orange-600 text-white transition-colors shrink-0 shadow-xs flex items-center gap-1"
                      title="Record Payment"
                    >
                      <span>Pay</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
