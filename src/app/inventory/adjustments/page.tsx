/**
 * @fileoverview Stock Adjustments & Discrepancy Reconciliation Management Page
 * @module app/inventory/adjustments/page
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI Standards v1.2.0 (STANDARDS.md)
 * - Complete audit trail of physical inventory reconciliations, shrinkage losses, and write-offs
 * - Reason categorization: Damage, Expiration, Theft/Loss, Physical Count Discrepancy, Entry Correction
 * - Authorization workflows: Draft -> Pending Approval -> Approved / Reconciled
 *
 * @author Senior Inventory & Stock Ledger Engineer
 */

"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import {
  SlidersHorizontal,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  AlertTriangle,
  RotateCcw,
  Warehouse,
  User,
  FileText,
  DollarSign,
  TrendingDown,
  Layers,
  ShieldAlert,
  ChevronDown,
  ChevronUp,
  X,
} from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Sidebar } from "@/components/layout/Sidebar";
import { QuickPosModal } from "@/components/pos/QuickPosModal";
import { CommandPaletteModal } from "@/components/dashboard/CommandPaletteModal";
import { StockAdjustmentModal } from "@/components/inventory/StockAdjustmentModal";
import { ServerOfflineView } from "@/components/common/ServerOfflineView";
import { useSystemHealth } from "@/context/SystemHealthContext";
import { stockLedgerStore } from "@/lib/stock-ledger-store";
import {
  StockAdjustment,
  StockAdjustmentReason,
  StockAdjustmentStatus,
} from "@/types/inventory-management";
import { formatCurrency, cn } from "@/lib/utils";

/**
 * Format timestamp into readable localized date
 */
function formatAdjustmentDate(isoString: string): string {
  try {
    const d = new Date(isoString);
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).format(d);
  } catch {
    return isoString;
  }
}

/**
 * Reason badge styling
 */
function getReasonBadge(reason: StockAdjustmentReason) {
  switch (reason) {
    case "DAMAGE":
      return {
        label: "Damage Write-off",
        badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
      };
    case "EXPIRY":
      return {
        label: "Expired Batch",
        badgeClass: "bg-orange-50 text-orange-700 border-orange-200",
      };
    case "THEFT_LOSS":
      return {
        label: "Theft / Loss",
        badgeClass: "bg-red-50 text-red-800 border-red-200",
      };
    case "PHYSICAL_COUNT_DISCREPANCY":
      return {
        label: "Count Discrepancy",
        badgeClass: "bg-purple-50 text-purple-700 border-purple-200",
      };
    case "DATA_ENTRY_ERROR":
      return {
        label: "Data Correction",
        badgeClass: "bg-blue-50 text-blue-700 border-blue-200",
      };
    default:
      return {
        label: "Operational Audit",
        badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
      };
  }
}

/**
 * Workflow status badge styling
 */
function getStatusBadge(status: StockAdjustmentStatus) {
  switch (status) {
    case "APPROVED":
      return {
        label: "Approved & Reconciled",
        badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
        icon: CheckCircle2,
      };
    case "PENDING_APPROVAL":
      return {
        label: "Pending Review",
        badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
        icon: Clock,
      };
    case "DRAFT":
      return {
        label: "Draft Voucher",
        badgeClass: "bg-slate-100 text-slate-600 border-slate-200",
        icon: FileText,
      };
    case "REJECTED":
    default:
      return {
        label: "Rejected",
        badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
        icon: AlertTriangle,
      };
  }
}

export default function StockAdjustmentsPage() {
  const { isFullyConnected } = useSystemHealth();
  // Navigation & Shell
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isOpenMobile, setIsOpenMobile] = useState(false);
  const [isPosOpen, setIsPosOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);

  // Adjustments Data State
  const [adjustments, setAdjustments] = useState<StockAdjustment[]>([]);
  const [isAdjustmentModalOpen, setIsAdjustmentModalOpen] = useState(false);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");
  const [selectedReason, setSelectedReason] = useState<string>("ALL");

  const refreshAdjustments = useCallback(() => {
    const list = stockLedgerStore.getAdjustments();
    setAdjustments(list);
  }, []);

  useEffect(() => {
    refreshAdjustments();
    const unsubscribe = stockLedgerStore.subscribe(() => {
      refreshAdjustments();
    });
    return () => unsubscribe();
  }, [refreshAdjustments]);

  // One-click quick approve handler for pending reviews
  const handleApproveAdjustment = (id: string) => {
    setAdjustments((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              status: "APPROVED",
              approvedBy: "Current Store Manager (Verified)",
              approvedAt: new Date().toISOString(),
            }
          : item
      )
    );
  };

  // Filtered adjustments
  const filteredAdjustments = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    return adjustments.filter((adj) => {
      if (query) {
        const matchesName = adj.productName.toLowerCase().includes(query);
        const matchesSku = adj.sku.toLowerCase().includes(query);
        const matchesVoucher = adj.voucherNumber.toLowerCase().includes(query);
        const matchesNotes = adj.notes.toLowerCase().includes(query);
        if (!matchesName && !matchesSku && !matchesVoucher && !matchesNotes) {
          return false;
        }
      }

      if (selectedStatus !== "ALL" && adj.status !== selectedStatus) {
        return false;
      }

      if (selectedReason !== "ALL" && adj.reason !== selectedReason) {
        return false;
      }

      return true;
    });
  }, [adjustments, searchQuery, selectedStatus, selectedReason]);

  // Summary Metrics
  const pendingCount = adjustments.filter(
    (a) => a.status === "PENDING_APPROVAL"
  ).length;

  const totalShrinkageValue = adjustments
    .filter((a) => a.varianceQuantity < 0)
    .reduce((sum, a) => sum + Math.abs(a.totalVarianceCost), 0);

  const netVarianceUnits = adjustments.reduce(
    (sum, a) => sum + a.varianceQuantity,
    0
  );

  const approvedCount = adjustments.filter(
    (a) => a.status === "APPROVED"
  ).length;

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Primary Sidebar */}
      <Sidebar
        isCollapsed={isSidebarCollapsed}
        isOpenMobile={isOpenMobile}
        onCloseMobile={() => setIsOpenMobile(false)}
        currentPath="/inventory/adjustments"
      />

      <div className="flex-1 flex flex-col min-w-0">
        <Header
          isCollapsed={isSidebarCollapsed}
          onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
          onOpenMobile={() => setIsOpenMobile(true)}
          onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
          onOpenPos={() => setIsPosOpen(true)}
          onAddNew={() => setIsAdjustmentModalOpen(true)}
        />

        {!isFullyConnected ? (
          <ServerOfflineView pageTitle="Stock Adjustments" />
        ) : (
          <main className="flex-1 p-4 md:p-6 lg:p-8 space-y-6 max-w-[1600px] w-full mx-auto">
            {/* Breadcrumb & Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
                <Link
                  href="/"
                  className="hover:text-orange-600 transition-colors"
                >
                  Dashboard
                </Link>
                <span>/</span>
                <Link
                  href="/inventory/stock-ledger"
                  className="hover:text-orange-600 transition-colors"
                >
                  Inventory
                </Link>
                <span>/</span>
                <span className="text-orange-600 font-semibold">
                  Stock Adjustments
                </span>
              </div>
              <div className="flex items-center gap-3">
                <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2.5">
                  <SlidersHorizontal className="w-7 h-7 text-purple-600" />
                  Stock Adjustments & Discrepancy Auditing
                </h1>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200">
                  Loss Prevention
                </span>
              </div>
              <p className="text-xs md:text-sm text-slate-500 mt-1 max-w-3xl">
                Authorize physical cycle count discrepancies, shrinkage losses, damaged goods write-offs, and clerical corrections.
              </p>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-2.5 self-start sm:self-auto">
              <Link
                href="/inventory/stock-ledger"
                className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-xl transition-colors shadow-2xs"
              >
                View Full Ledger
              </Link>

              <button
                onClick={() => setIsAdjustmentModalOpen(true)}
                className="px-4 py-2.5 bg-orange-500 hover:bg-orange-600 active:scale-98 text-white font-bold rounded-xl text-xs shadow-sm transition-all flex items-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>+ New Stock Adjustment</span>
              </button>
            </div>
          </div>

          {/* KPI Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 md:p-5 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-1">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Pending Reviews</span>
                <Clock className="w-4 h-4 text-amber-500" />
              </div>
              <div className="text-2xl font-extrabold text-amber-600">
                {pendingCount}
              </div>
              <p className="text-[11px] text-slate-400">
                Awaiting managerial sign-off
              </p>
            </div>

            <div className="p-4 md:p-5 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-1">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Reconciled Audits</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              </div>
              <div className="text-2xl font-extrabold text-emerald-600">
                {approvedCount}
              </div>
              <p className="text-[11px] text-slate-400">
                Adjustments posted to ledger
              </p>
            </div>

            <div className="p-4 md:p-5 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-1">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Total Shrinkage Outlay</span>
                <TrendingDown className="w-4 h-4 text-rose-500" />
              </div>
              <div className="text-2xl font-extrabold text-rose-600">
                {formatCurrency(totalShrinkageValue, true)}
              </div>
              <p className="text-[11px] text-slate-400">
                Damage, expiry & loss write-offs
              </p>
            </div>

            <div className="p-4 md:p-5 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-1">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Net Quantity Delta</span>
                <Layers className="w-4 h-4 text-slate-500" />
              </div>
              <div
                className={cn(
                  "text-2xl font-extrabold",
                  netVarianceUnits >= 0 ? "text-emerald-600" : "text-rose-600"
                )}
              >
                {netVarianceUnits >= 0
                  ? `+${netVarianceUnits}`
                  : netVarianceUnits}{" "}
                <span className="text-xs font-normal text-slate-500">units</span>
              </div>
              <p className="text-[11px] text-slate-400">
                Cumulative physical balance variance
              </p>
            </div>
          </div>

          {/* Discrepancy Reconciliation Table Container */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden flex flex-col">
            {/* Table Controls */}
            <div className="p-4 md:p-5 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3 bg-slate-50/50">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by Voucher #, Product, SKU, Notes..."
                  className="w-full pl-9 pr-9 py-2 bg-white border border-slate-200 rounded-xl text-xs md:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery("")}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Status and Reason filters */}
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 shadow-2xs">
                  <span className="text-slate-400">Status:</span>
                  <select
                    value={selectedStatus}
                    onChange={(e) => setSelectedStatus(e.target.value)}
                    className="bg-transparent text-slate-700 font-medium focus:outline-hidden cursor-pointer"
                  >
                    <option value="ALL">All Statuses</option>
                    <option value="APPROVED">Approved</option>
                    <option value="PENDING_APPROVAL">Pending Review</option>
                    <option value="DRAFT">Draft</option>
                  </select>
                </div>

                <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 shadow-2xs">
                  <span className="text-slate-400">Reason:</span>
                  <select
                    value={selectedReason}
                    onChange={(e) => setSelectedReason(e.target.value)}
                    className="bg-transparent text-slate-700 font-medium focus:outline-hidden cursor-pointer"
                  >
                    <option value="ALL">All Reasons</option>
                    <option value="DAMAGE">Damaged Goods</option>
                    <option value="EXPIRY">Expired Batch</option>
                    <option value="THEFT_LOSS">Theft / Loss</option>
                    <option value="PHYSICAL_COUNT_DISCREPANCY">
                      Count Discrepancy
                    </option>
                    <option value="DATA_ENTRY_ERROR">Data Correction</option>
                  </select>
                </div>

                {(searchQuery ||
                  selectedStatus !== "ALL" ||
                  selectedReason !== "ALL") && (
                  <button
                    onClick={() => {
                      setSearchQuery("");
                      setSelectedStatus("ALL");
                      setSelectedReason("ALL");
                    }}
                    className="text-xs text-orange-600 hover:text-orange-700 font-semibold underline underline-offset-2 ml-1 cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-600 uppercase font-bold text-[10px] tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Voucher #</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Product & SKU</th>
                    <th className="py-3 px-4">Facility</th>
                    <th className="py-3 px-4 text-center">System vs Physical</th>
                    <th className="py-3 px-4 text-right">Variance</th>
                    <th className="py-3 px-4 text-right">Valuation Impact</th>
                    <th className="py-3 px-4">Reason Category</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Auditor / Authorizer</th>
                    <th className="py-3 px-4 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredAdjustments.length > 0 ? (
                    filteredAdjustments.map((adj) => {
                      const reasonConfig = getReasonBadge(adj.reason);
                      const statusConfig = getStatusBadge(adj.status);
                      const StatusIcon = statusConfig.icon;
                      const isPositive = adj.varianceQuantity > 0;

                      return (
                        <tr
                          key={adj.id}
                          className="hover:bg-slate-50/80 transition-colors"
                        >
                          {/* Voucher Code */}
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <span className="font-mono font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded border border-slate-200 text-[11px]">
                              {adj.voucherNumber}
                            </span>
                          </td>

                          {/* Date */}
                          <td className="py-3.5 px-4 whitespace-nowrap text-slate-500 font-medium">
                            {formatAdjustmentDate(adj.adjustmentDate)}
                          </td>

                          {/* Product */}
                          <td className="py-3.5 px-4">
                            <div className="font-bold text-slate-900">
                              {adj.productName}
                            </div>
                            <div className="text-[11px] font-mono text-slate-400">
                              {adj.sku}
                            </div>
                          </td>

                          {/* Warehouse */}
                          <td className="py-3.5 px-4 whitespace-nowrap text-slate-600 text-[11px]">
                            <div className="truncate max-w-[130px]" title={adj.warehouseName}>
                              {adj.warehouseName}
                            </div>
                          </td>

                          {/* Count comparison */}
                          <td className="py-3.5 px-4 text-center whitespace-nowrap">
                            <span className="text-slate-400">{adj.systemQuantity}</span>
                            <span className="text-slate-300 mx-1.5">→</span>
                            <strong className="text-slate-900 font-bold">
                              {adj.physicalQuantity}
                            </strong>
                          </td>

                          {/* Variance Units */}
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <span
                              className={cn(
                                "font-extrabold px-2 py-0.5 rounded-full text-xs",
                                isPositive
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-rose-50 text-rose-700"
                              )}
                            >
                              {isPositive
                                ? `+${adj.varianceQuantity}`
                                : adj.varianceQuantity}
                            </span>
                          </td>

                          {/* Cost Impact */}
                          <td className="py-3.5 px-4 text-right whitespace-nowrap font-bold">
                            <span
                              className={
                                adj.totalVarianceCost >= 0
                                  ? "text-emerald-700"
                                  : "text-rose-700"
                              }
                            >
                              {formatCurrency(adj.totalVarianceCost, true)}
                            </span>
                          </td>

                          {/* Reason */}
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <span
                              className={cn(
                                "px-2 py-0.5 rounded-md text-[10px] font-bold border",
                                reasonConfig.badgeClass
                              )}
                            >
                              {reasonConfig.label}
                            </span>
                          </td>

                          {/* Status */}
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <span
                              className={cn(
                                "inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold border",
                                statusConfig.badgeClass
                              )}
                            >
                              <StatusIcon className="w-3 h-3" />
                              {statusConfig.label}
                            </span>
                          </td>

                          {/* Auditor / Approver */}
                          <td className="py-3.5 px-4 text-[11px] text-slate-600">
                            <div>{adj.countedBy}</div>
                            {adj.approvedBy && (
                              <div className="text-emerald-700 text-[10px] font-medium">
                                Appr: {adj.approvedBy}
                              </div>
                            )}
                          </td>

                          {/* Action */}
                          <td className="py-3.5 px-4 text-center whitespace-nowrap">
                            {adj.status === "PENDING_APPROVAL" ? (
                              <button
                                onClick={() => handleApproveAdjustment(adj.id)}
                                className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-[11px] shadow-2xs transition-colors cursor-pointer"
                              >
                                Approve
                              </button>
                            ) : (
                              <span className="text-slate-300 text-xs">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={11} className="py-12 text-center text-slate-400">
                        <div className="max-w-xs mx-auto space-y-2">
                          <SlidersHorizontal className="w-8 h-8 mx-auto text-slate-300" />
                          <p className="font-semibold text-slate-700">
                            No adjustments match criteria
                          </p>
                          <p className="text-xs text-slate-400">
                            Clear filters to review historical discrepancy vouchers.
                          </p>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Table Footer */}
            <div className="p-4 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between text-xs text-slate-500">
              <span>
                Total vouchers recorded:{" "}
                <strong className="text-slate-900">{adjustments.length}</strong>
              </span>
              <span>
                Audit policy: All adjustments {">"} $100 require store manager sign-off
              </span>
            </div>
          </div>
        </main>
        )}
      </div>

      {/* Stock Adjustment Modal */}
      <StockAdjustmentModal
        isOpen={isAdjustmentModalOpen}
        onClose={() => setIsAdjustmentModalOpen(false)}
        onAdjustmentSuccess={() => {
          refreshAdjustments();
        }}
      />

      {/* Quick POS Modal */}
      <QuickPosModal
        isOpen={isPosOpen}
        onClose={() => setIsPosOpen(false)}
        onSuccess={() => {
          refreshAdjustments();
        }}
      />

      {/* Command Palette */}
      <CommandPaletteModal
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        onOpenPos={() => setIsPosOpen(true)}
      />
    </div>
  );
}
