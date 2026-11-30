/**
 * @fileoverview Comprehensive Searchable Historical Invoice Ledger Table
 * @module components/billing/InvoiceListTable
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI Standards v1.2.0 (STANDARDS.md)
 * - Real-time filtering by status (PAID, PARTIAL, UNPAID, CANCELLED, RETURNED), customer, and dates.
 * - Summary KPI cards: Total Invoices, Total Revenue, Total Collected, Outstanding Dues.
 * - Contextual actions: View/Print GST Tax Invoice, Settle Pending Balance, and Export.
 *
 * @author Senior Development Team
 */

"use client";

import React, { useState, useMemo } from "react";
import {
  Search,
  Filter,
  FileText,
  Printer,
  Eye,
  CreditCard,
  Building,
  CheckCircle2,
  Clock,
  AlertCircle,
  XCircle,
  RotateCcw,
  Download,
  Calendar,
  ArrowUpDown,
  ChevronRight,
  TrendingUp,
  Receipt,
  User,
} from "lucide-react";
import { Invoice, InvoiceStatus, PaymentRecord } from "@/types/billing-management";
import { formatINR, formatIndianDate, roundToTwo } from "@/lib/gst";
import { GSTInvoiceViewModal } from "./GSTInvoiceViewModal";
import { cn } from "@/lib/utils";
import { useSystemHealth } from "@/context/SystemHealthContext";
import { ServerOfflineCard } from "@/components/common/ServerOfflineCard";

export interface InvoiceListTableProps {
  /** Array of historical invoices */
  invoices: Invoice[];
  /** Callback to update invoices (e.g. settling dues or cancelling) */
  onUpdateInvoices?: (updatedList: Invoice[]) => void;
}

export function InvoiceListTable({
  invoices,
  onUpdateInvoices,
}: InvoiceListTableProps) {
  const { isFullyConnected } = useSystemHealth();
  // --- 1. State Hooks ---
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<InvoiceStatus | "ALL">("ALL");
  const [sortBy, setSortBy] = useState<"date" | "total" | "invoiceNo">("date");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");

  // Selected invoice for viewing GST modal
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);

  // Quick Settle Balance State
  const [settleInvoice, setSettleInvoice] = useState<Invoice | null>(null);
  const [settleAmount, setSettleAmount] = useState<number>(0);
  const [settleMethod, setSettleMethod] = useState<string>("UPI");
  const [settleRef, setSettleRef] = useState<string>("");

  // --- 2. KPI Metrics Computations ---
  const kpis = useMemo(() => {
    let totalRevenue = 0;
    let totalCollected = 0;
    let totalOutstanding = 0;
    let paidCount = 0;

    invoices.forEach((inv) => {
      if (inv.status !== "CANCELLED") {
        totalRevenue += inv.grandTotal;
        totalCollected += inv.amountPaid;
        totalOutstanding += inv.balanceDue;
        if (inv.status === "PAID") paidCount++;
      }
    });

    return {
      totalCount: invoices.length,
      totalRevenue: roundToTwo(totalRevenue),
      totalCollected: roundToTwo(totalCollected),
      totalOutstanding: roundToTwo(totalOutstanding),
      collectionRate:
        totalRevenue > 0
          ? Math.round((totalCollected / totalRevenue) * 100)
          : 100,
    };
  }, [invoices]);

  // --- 3. Filtered & Sorted Invoices ---
  const filteredInvoices = useMemo(() => {
    return invoices
      .filter((inv) => {
        // Status filter
        if (statusFilter !== "ALL" && inv.status !== statusFilter) {
          return false;
        }

        // Search filter
        if (searchTerm.trim()) {
          const q = searchTerm.toLowerCase().trim();
          const matchesNo = inv.invoiceNumber.toLowerCase().includes(q);
          const matchesCustomer = inv.customer.name.toLowerCase().includes(q);
          const matchesMobile = inv.customer.mobile.includes(q);
          const matchesGstin =
            inv.customer.gstin && inv.customer.gstin.toLowerCase().includes(q);

          if (!matchesNo && !matchesCustomer && !matchesMobile && !matchesGstin) {
            return false;
          }
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === "date") {
          const tA = new Date(a.invoiceDate).getTime();
          const tB = new Date(b.invoiceDate).getTime();
          return sortOrder === "asc" ? tA - tB : tB - tA;
        }
        if (sortBy === "total") {
          return sortOrder === "asc"
            ? a.grandTotal - b.grandTotal
            : b.grandTotal - a.grandTotal;
        }
        if (sortBy === "invoiceNo") {
          return sortOrder === "asc"
            ? a.invoiceNumber.localeCompare(b.invoiceNumber)
            : b.invoiceNumber.localeCompare(a.invoiceNumber);
        }
        return 0;
      });
  }, [invoices, statusFilter, searchTerm, sortBy, sortOrder]);

  // --- 4. Event Handlers ---
  const handleOpenViewModal = (invoice: Invoice) => {
    setSelectedInvoice(invoice);
    setIsViewModalOpen(true);
  };

  const handleOpenSettle = (invoice: Invoice) => {
    setSettleInvoice(invoice);
    setSettleAmount(invoice.balanceDue);
    setSettleMethod("UPI");
    setSettleRef("");
  };

  const handleConfirmSettle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!settleInvoice || settleAmount <= 0) return;

    const newPayment: PaymentRecord = {
      id: `pay-${Date.now()}`,
      amount: settleAmount,
      method: settleMethod as any,
      transactionReference: settleRef.trim() || `SETTLE-${Date.now()}`,
      paidAt: new Date().toISOString(),
      notes: "Settlement of outstanding balance",
    };

    const newAmountPaid = roundToTwo(settleInvoice.amountPaid + settleAmount);
    const newBalanceDue = Math.max(0, roundToTwo(settleInvoice.grandTotal - newAmountPaid));
    const newStatus: InvoiceStatus = newBalanceDue === 0 ? "PAID" : "PARTIAL";

    const updatedInvoices = invoices.map((inv) => {
      if (inv.id !== settleInvoice.id) return inv;
      return {
        ...inv,
        amountPaid: newAmountPaid,
        balanceDue: newBalanceDue,
        status: newStatus,
        payments: [...inv.payments, newPayment],
        updatedAt: new Date().toISOString(),
      };
    });

    if (onUpdateInvoices) {
      onUpdateInvoices(updatedInvoices);
    }
    setSettleInvoice(null);
  };

  const handleExportCsv = () => {
    const headers = [
      "Invoice Number",
      "Date",
      "Customer",
      "Mobile",
      "GSTIN",
      "State",
      "Grand Total",
      "Amount Paid",
      "Balance Due",
      "Status",
    ];
    const rows = filteredInvoices.map((inv) => [
      inv.invoiceNumber,
      inv.invoiceDate,
      `"${inv.customer.name}"`,
      inv.customer.mobile,
      inv.customer.gstin || "N/A",
      inv.customer.state,
      inv.grandTotal,
      inv.amountPaid,
      inv.balanceDue,
      inv.status,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Invoices_Ledger_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  return (
    <div className="space-y-4">
      {/* 1. Executive Metric Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
              Total Invoices
            </span>
            <span className="text-2xl font-black text-slate-900 mt-1 block">
              {kpis.totalCount}
            </span>
            <span className="text-xs text-slate-500 font-medium">
              Lifetime historical bills
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center">
            <Receipt className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
              Billed Revenue
            </span>
            <span className="text-2xl font-black text-slate-900 mt-1 block">
              {formatINR(kpis.totalRevenue)}
            </span>
            <span className="text-xs text-emerald-600 font-semibold flex items-center gap-1">
              <TrendingUp className="w-3 h-3" /> All issued invoices
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CreditCard className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
              Collected Amount
            </span>
            <span className="text-2xl font-black text-emerald-600 mt-1 block">
              {formatINR(kpis.totalCollected)}
            </span>
            <span className="text-xs text-slate-500 font-medium">
              {kpis.collectionRate}% realized cash flow
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
              Outstanding Dues
            </span>
            <span className="text-2xl font-black text-red-600 mt-1 block">
              {formatINR(kpis.totalOutstanding)}
            </span>
            <span className="text-xs text-amber-600 font-semibold">
              Pending client settlement
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Clock className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* 2. Search, Status Tabs & Action Ribbon */}
      <div className="bg-white rounded-xl border border-slate-200 p-3 sm:p-4 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row items-center justify-between gap-3">
          {/* Search box */}
          <div className="relative w-full md:w-96">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by invoice #, customer name, mobile, GSTIN..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>

          {/* Export & Refresh */}
          <div className="flex items-center gap-2 self-end md:self-auto">
            <button
              onClick={handleExportCsv}
              className="px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg flex items-center gap-1.5 transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs scrollbar-none border-t border-slate-100 pt-3">
          {[
            { id: "ALL", label: "All Invoices" },
            { id: "PAID", label: "Paid" },
            { id: "PARTIAL", label: "Partially Paid" },
            { id: "UNPAID", label: "Unpaid / Due" },
            { id: "CANCELLED", label: "Cancelled" },
            { id: "RETURNED", label: "Returned" },
          ].map((tab) => {
            const count =
              tab.id === "ALL"
                ? invoices.length
                : invoices.filter((i) => i.status === tab.id).length;
            const isActive = statusFilter === tab.id;

            return (
              <button
                key={tab.id}
                onClick={() => setStatusFilter(tab.id as any)}
                className={cn(
                  "px-3 py-1.5 rounded-lg font-semibold shrink-0 transition-colors flex items-center gap-1.5",
                  isActive
                    ? "bg-slate-900 text-white shadow-xs"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                )}
              >
                <span>{tab.label}</span>
                <span
                  className={cn(
                    "px-1.5 py-0.2 text-[10px] rounded-full font-bold",
                    isActive
                      ? "bg-orange-500 text-white"
                      : "bg-slate-200 text-slate-700"
                  )}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Invoices Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase text-[11px] tracking-wider">
              <tr>
                <th className="py-3 px-3">Invoice Details</th>
                <th className="py-3 px-3">Customer & Place of Supply</th>
                <th className="py-3 px-3 text-center">Items</th>
                <th className="py-3 px-3 text-right">Grand Total</th>
                <th className="py-3 px-3 text-right">Paid / Balance</th>
                <th className="py-3 px-3 text-center">Status</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredInvoices.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-0">
                    {!isFullyConnected ? (
                      <ServerOfflineCard entityName="invoices" />
                    ) : (
                      <div className="p-8 text-center text-slate-400">
                        <FileText className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                        <p className="font-semibold text-slate-600">
                          No invoices found matching criteria.
                        </p>
                      </div>
                    )}
                  </td>
                </tr>
              ) : (
                filteredInvoices.map((inv) => {
                  const isInter =
                    inv.placeOfSupplyCode !== inv.business.stateCode;
                  const isPaid = inv.status === "PAID";
                  const isPartial = inv.status === "PARTIAL";

                  return (
                    <tr
                      key={inv.id}
                      className="hover:bg-slate-50/70 transition-colors"
                    >
                      {/* Invoice Details */}
                      <td className="py-3 px-3">
                        <button
                          onClick={() => handleOpenViewModal(inv)}
                          className="font-mono font-bold text-slate-900 hover:text-orange-600 flex items-center gap-1.5 transition-colors"
                        >
                          <FileText className="w-3.5 h-3.5 text-orange-500" />
                          <span>{inv.invoiceNumber}</span>
                        </button>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {formatIndianDate(inv.invoiceDate)}
                        </div>
                      </td>

                      {/* Customer & Place of Supply */}
                      <td className="py-3 px-3">
                        <div className="font-bold text-slate-900">
                          {inv.customer.name}
                        </div>
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mt-0.5">
                          <span>{inv.customer.mobile}</span>
                          <span>•</span>
                          <span>
                            {inv.customer.state} ({inv.placeOfSupplyCode})
                          </span>
                          <span
                            className={cn(
                              "px-1.5 py-0.2 text-[9px] font-bold rounded",
                              isInter
                                ? "bg-blue-100 text-blue-700"
                                : "bg-emerald-100 text-emerald-700"
                            )}
                          >
                            {isInter ? "IGST" : "CGST+SGST"}
                          </span>
                        </div>
                      </td>

                      {/* Items Count */}
                      <td className="py-3 px-3 text-center">
                        <span className="font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-full">
                          {inv.items.length} items
                        </span>
                      </td>

                      {/* Grand Total */}
                      <td className="py-3 px-3 text-right">
                        <span className="font-black text-slate-900 font-mono text-sm block">
                          {formatINR(inv.grandTotal)}
                        </span>
                        {(inv.totalDiscount ?? 0) > 0 && (
                          <span className="text-[10px] text-emerald-600">
                            Saved {formatINR(inv.totalDiscount ?? 0, false)}
                          </span>
                        )}
                      </td>

                      {/* Paid & Balance */}
                      <td className="py-3 px-3 text-right font-mono">
                        <span className="font-semibold text-emerald-700 block">
                          {formatINR(inv.amountPaid)}
                        </span>
                        {inv.balanceDue > 0 ? (
                          <span className="font-bold text-red-600 text-[11px]">
                            Due: {formatINR(inv.balanceDue)}
                          </span>
                        ) : (
                          <span className="text-[10px] text-slate-400">
                            Settled
                          </span>
                        )}
                      </td>

                      {/* Status */}
                      <td className="py-3 px-3 text-center">
                        <span
                          className={cn(
                            "px-2.5 py-1 text-[10px] font-extrabold uppercase rounded-full border",
                            isPaid &&
                              "bg-emerald-50 text-emerald-700 border-emerald-200",
                            isPartial &&
                              "bg-amber-50 text-amber-700 border-amber-200",
                            inv.status === "UNPAID" &&
                              "bg-red-50 text-red-700 border-red-200",
                            inv.status === "CANCELLED" &&
                              "bg-slate-100 text-slate-600 border-slate-200",
                            inv.status === "RETURNED" &&
                              "bg-purple-50 text-purple-700 border-purple-200"
                          )}
                        >
                          {inv.status}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Settle Balance Button */}
                          {inv.balanceDue > 0 && inv.status !== "CANCELLED" && (
                            <button
                              onClick={() => handleOpenSettle(inv)}
                              className="px-2.5 py-1 text-[11px] font-bold text-amber-800 bg-amber-100 hover:bg-amber-200 rounded-lg transition-colors flex items-center gap-1"
                              title="Record balance settlement payment"
                            >
                              <CreditCard className="w-3 h-3" />
                              <span>Settle</span>
                            </button>
                          )}

                          {/* View / Print button */}
                          <button
                            onClick={() => handleOpenViewModal(inv)}
                            className="p-1.5 text-slate-600 hover:text-orange-600 hover:bg-orange-50 rounded-lg border border-slate-200 transition-colors"
                            title="View & Print GST Invoice"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Settle Balance Quick Modal */}
      {settleInvoice && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <h4 className="font-bold text-sm">Settle Invoice Balance</h4>
                <p className="text-xs text-slate-400 font-mono">
                  {settleInvoice.invoiceNumber} • {settleInvoice.customer.name}
                </p>
              </div>
              <button
                onClick={() => setSettleInvoice(null)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleConfirmSettle} className="p-5 space-y-4">
              <div className="bg-amber-50 border border-amber-200 p-3 rounded-xl text-xs text-amber-800 flex justify-between items-center">
                <span>Total Outstanding Balance:</span>
                <span className="font-black text-sm text-red-600">
                  {formatINR(settleInvoice.balanceDue)}
                </span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Settlement Amount (₹)
                </label>
                <input
                  type="number"
                  min="1"
                  max={settleInvoice.balanceDue}
                  value={settleAmount}
                  onChange={(e) =>
                    setSettleAmount(parseFloat(e.target.value) || 0)
                  }
                  className="w-full px-3 py-2 text-sm font-bold text-slate-900 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Payment Mode
                </label>
                <select
                  value={settleMethod}
                  onChange={(e) => setSettleMethod(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 bg-white"
                >
                  <option value="UPI">UPI / QR</option>
                  <option value="CASH">Cash</option>
                  <option value="CARD">Debit / Credit Card</option>
                  <option value="BANK_TRANSFER">Bank Transfer (NEFT/RTGS)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Transaction Reference / UTR
                </label>
                <input
                  type="text"
                  placeholder="e.g. UPI/20261115/48910"
                  value={settleRef}
                  onChange={(e) => setSettleRef(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setSettleInvoice(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold text-white bg-orange-500 hover:bg-orange-600 rounded-lg shadow-sm"
                >
                  Confirm & Update Ledger
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* GST Tax Invoice Viewer Modal */}
      <GSTInvoiceViewModal
        isOpen={isViewModalOpen}
        invoice={selectedInvoice}
        onClose={() => setIsViewModalOpen(false)}
      />
    </div>
  );
}
