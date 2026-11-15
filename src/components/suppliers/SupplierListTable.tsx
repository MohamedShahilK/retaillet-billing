/**
 * @fileoverview Searchable Supplier Directory and Accounts Payable Data Table
 * @module components/suppliers/SupplierListTable
 *
 * Requirements & Standards:
 * - Conforms strictly to Retaillet UI Standards v1.2.0 (STANDARDS.md)
 * - Complete supplier directory displaying statutory GSTIN, contact points,
 *   lifetime procurement spend, and pending accounts payable liabilities.
 * - Multi-criteria live filtering, column sorting, pagination, and bulk actions.
 * - Zero uncaught exceptions, accessible row controls, and high-contrast color badges.
 *
 * @author Senior Development Team
 */

"use client";

import React, { useState, useMemo } from "react";
import {
  Search,
  Filter,
  ArrowUpDown,
  MoreVertical,
  Building2,
  Phone,
  Mail,
  Copy,
  Check,
  Eye,
  CreditCard,
  Edit2,
  Trash2,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Download,
  AlertCircle,
  Plus,
} from "lucide-react";
import {
  Supplier,
  PaymentTerms,
  SupplierStatus,
} from "@/types/supplier-management";
import { formatCurrency, cn } from "@/lib/utils";

/**
 * Props definition for SupplierListTable
 */
export interface SupplierListTableProps {
  /** Supplier dataset */
  suppliers: Supplier[];
  /** On view supplier 360 drawer */
  onViewSupplier: (supplier: Supplier) => void;
  /** On edit supplier */
  onEditSupplier: (supplier: Supplier) => void;
  /** On record payment disbursement for this supplier */
  onRecordPayment: (supplier: Supplier) => void;
  /** On delete / remove supplier */
  onDeleteSupplier: (supplierId: string) => void;
  /** Trigger to open Add Supplier modal */
  onAddNewSupplier: () => void;
}

type SortField = "companyName" | "totalPurchases" | "pendingBalance" | "createdAt";

/**
 * Supplier Directory Data Table
 */
export function SupplierListTable({
  suppliers,
  onViewSupplier,
  onEditSupplier,
  onRecordPayment,
  onDeleteSupplier,
  onAddNewSupplier,
}: SupplierListTableProps) {
  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [paymentTermsFilter, setPaymentTermsFilter] = useState<string>("All");
  const [balanceFilter, setBalanceFilter] = useState<string>("All");

  // Sorting state
  const [sortField, setSortField] = useState<SortField>("pendingBalance");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");

  // Selection & Pagination
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [copiedGstin, setCopiedGstin] = useState<string | null>(null);

  // Active action menu open dropdown
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);

  const copyGstin = (e: React.MouseEvent, gstin: string) => {
    e.stopPropagation();
    navigator.clipboard.writeText(gstin);
    setCopiedGstin(gstin);
    setTimeout(() => setCopiedGstin(null), 2000);
  };

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDirection("desc");
    }
  };

  // Filtered and sorted dataset
  const filteredSuppliers = useMemo(() => {
    return suppliers.filter((supplier) => {
      // Search query across name, contact, phone, email, and GSTIN
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const matchesQuery =
          supplier.companyName.toLowerCase().includes(query) ||
          supplier.contactPerson.toLowerCase().includes(query) ||
          supplier.phone.toLowerCase().includes(query) ||
          supplier.email.toLowerCase().includes(query) ||
          supplier.gstin.toLowerCase().includes(query);

        if (!matchesQuery) return false;
      }

      // Status filter
      if (statusFilter !== "All" && supplier.status !== statusFilter) {
        return false;
      }

      // Payment terms filter
      if (paymentTermsFilter !== "All" && supplier.paymentTerms !== paymentTermsFilter) {
        return false;
      }

      // Balance filter
      if (balanceFilter === "Pending" && supplier.pendingBalance <= 0) {
        return false;
      }
      if (balanceFilter === "Cleared" && supplier.pendingBalance > 0) {
        return false;
      }

      return true;
    });
  }, [suppliers, searchQuery, statusFilter, paymentTermsFilter, balanceFilter]);

  const sortedSuppliers = useMemo(() => {
    return [...filteredSuppliers].sort((a, b) => {
      let comparison = 0;
      if (sortField === "companyName") {
        comparison = a.companyName.localeCompare(b.companyName);
      } else if (sortField === "totalPurchases") {
        comparison = a.totalPurchases - b.totalPurchases;
      } else if (sortField === "pendingBalance") {
        comparison = a.pendingBalance - b.pendingBalance;
      } else if (sortField === "createdAt") {
        comparison = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      }
      return sortDirection === "asc" ? comparison : -comparison;
    });
  }, [filteredSuppliers, sortField, sortDirection]);

  // Paginated records
  const totalPages = Math.ceil(sortedSuppliers.length / pageSize) || 1;
  const paginatedSuppliers = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedSuppliers.slice(start, start + pageSize);
  }, [sortedSuppliers, currentPage, pageSize]);

  // Bulk selection handlers
  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(new Set(paginatedSuppliers.map((s) => s.id)));
    } else {
      setSelectedIds(new Set());
    }
  };

  const handleSelectRow = (id: string, checked: boolean) => {
    const updated = new Set(selectedIds);
    if (checked) {
      updated.add(id);
    } else {
      updated.delete(id);
    }
    setSelectedIds(updated);
  };

  const exportToCsv = () => {
    const rows = sortedSuppliers.map((s) => ({
      "Company Name": s.companyName,
      "Contact Person": s.contactPerson,
      Phone: s.phone,
      Email: s.email,
      GSTIN: s.gstin,
      "Payment Terms": s.paymentTerms,
      "Total Purchases": s.totalPurchases,
      "Pending Balance": s.pendingBalance,
      "Bank Name": s.bankDetails.bankName,
      "Account Number": s.bankDetails.accountNumber,
      IFSC: s.bankDetails.ifscOrSwiftCode,
      Status: s.status,
    }));

    const headers = Object.keys(rows[0] || {}).join(",");
    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers, ...rows.map((row) => Object.values(row).map(v => `"${v}"`).join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `retaillet_suppliers_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
      {/* Table Control Header / Filter Toolbar */}
      <div className="p-4 md:p-5 border-b border-slate-200/80 bg-slate-50/50 space-y-3.5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Search Bar */}
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-2.5 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by company name, contact, phone, GSTIN..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full pl-9 pr-4 py-2 text-xs md:text-sm bg-white rounded-xl border border-slate-200 text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-100 focus:border-orange-500 transition-all shadow-2xs"
            />
          </div>

          {/* Quick Actions (Export, Add) */}
          <div className="flex items-center gap-2">
            <button
              onClick={exportToCsv}
              className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-colors shadow-2xs flex items-center gap-1.5"
              title="Export filtered directory to CSV"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Export CSV</span>
            </button>
            <button
              onClick={onAddNewSupplier}
              className="px-4 py-2 text-xs font-semibold text-white bg-orange-500 hover:bg-orange-600 rounded-xl transition-colors shadow-xs shadow-orange-500/20 flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Add Supplier</span>
            </button>
          </div>
        </div>

        {/* Filters Row */}
        <div className="flex items-center gap-2.5 flex-wrap pt-1">
          {/* Status Filter */}
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              Status:
            </span>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="text-xs py-1.5 px-2.5 bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:border-orange-500 font-medium"
            >
              <option value="All">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>

          {/* Payment Terms Filter */}
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              Terms:
            </span>
            <select
              value={paymentTermsFilter}
              onChange={(e) => {
                setPaymentTermsFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="text-xs py-1.5 px-2.5 bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:border-orange-500 font-medium"
            >
              <option value="All">All Credit Terms</option>
              <option value="Net 15">Net 15</option>
              <option value="Net 30">Net 30</option>
              <option value="Net 45">Net 45</option>
              <option value="Net 60">Net 60</option>
              <option value="Cash on Delivery">Cash on Delivery</option>
              <option value="Due on Receipt">Due on Receipt</option>
              <option value="Advance">Advance</option>
            </select>
          </div>

          {/* Balance Filter */}
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              Balance:
            </span>
            <select
              value={balanceFilter}
              onChange={(e) => {
                setBalanceFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="text-xs py-1.5 px-2.5 bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:border-orange-500 font-medium"
            >
              <option value="All">All Balances</option>
              <option value="Pending">Has Pending Balance</option>
              <option value="Cleared">Cleared ($0 Balance)</option>
            </select>
          </div>

          {/* Reset Filters */}
          {(searchQuery || statusFilter !== "All" || paymentTermsFilter !== "All" || balanceFilter !== "All") && (
            <button
              onClick={() => {
                setSearchQuery("");
                setStatusFilter("All");
                setPaymentTermsFilter("All");
                setBalanceFilter("All");
                setCurrentPage(1);
              }}
              className="text-xs text-orange-600 hover:text-orange-700 font-semibold px-2 py-1 rounded hover:bg-orange-50 transition-colors ml-auto"
            >
              Clear Filters
            </button>
          )}
        </div>
      </div>

      {/* Main Data Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold text-slate-500 uppercase tracking-wider select-none">
              <th className="py-3.5 pl-5 pr-3 w-10">
                <input
                  type="checkbox"
                  checked={
                    paginatedSuppliers.length > 0 &&
                    paginatedSuppliers.every((s) => selectedIds.has(s.id))
                  }
                  onChange={(e) => handleSelectAll(e.target.checked)}
                  className="rounded text-orange-500 focus:ring-orange-400"
                  aria-label="Select all suppliers on page"
                />
              </th>

              {/* Company & Contact Column */}
              <th
                onClick={() => handleSort("companyName")}
                className="py-3.5 px-3 cursor-pointer hover:text-slate-800 transition-colors"
              >
                <div className="flex items-center gap-1.5">
                  <span>Supplier / Company</span>
                  <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
                </div>
              </th>

              {/* Contact Person */}
              <th className="py-3.5 px-3">Contact Person & Phone</th>

              {/* GSTIN */}
              <th className="py-3.5 px-3">Statutory GSTIN</th>

              {/* Payment Terms */}
              <th className="py-3.5 px-3">Payment Terms</th>

              {/* Total Purchases */}
              <th
                onClick={() => handleSort("totalPurchases")}
                className="py-3.5 px-3 cursor-pointer hover:text-slate-800 transition-colors text-right"
              >
                <div className="flex items-center justify-end gap-1.5">
                  <span>Total Purchases</span>
                  <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
                </div>
              </th>

              {/* Pending Balance */}
              <th
                onClick={() => handleSort("pendingBalance")}
                className="py-3.5 px-3 cursor-pointer hover:text-slate-800 transition-colors text-right"
              >
                <div className="flex items-center justify-end gap-1.5">
                  <span>Pending AP Balance</span>
                  <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
                </div>
              </th>

              {/* Status */}
              <th className="py-3.5 px-3 text-center">Status</th>

              {/* Actions */}
              <th className="py-3.5 pl-3 pr-5 text-right">Actions</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
            {paginatedSuppliers.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-12 text-center">
                  <div className="max-w-xs mx-auto">
                    <Building2 className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                    <p className="text-sm font-bold text-slate-800">No Suppliers Found</p>
                    <p className="text-xs text-slate-500 mt-1">
                      No vendor records matched your active filter or search keywords.
                    </p>
                    <button
                      onClick={() => {
                        setSearchQuery("");
                        setStatusFilter("All");
                        setPaymentTermsFilter("All");
                        setBalanceFilter("All");
                      }}
                      className="mt-3 px-3 py-1.5 text-xs font-semibold text-orange-600 bg-orange-50 rounded-lg hover:bg-orange-100 transition-colors"
                    >
                      Reset All Filters
                    </button>
                  </div>
                </td>
              </tr>
            ) : (
              paginatedSuppliers.map((supplier) => {
                const isSelected = selectedIds.has(supplier.id);
                const hasPending = supplier.pendingBalance > 0;

                return (
                  <tr
                    key={supplier.id}
                    className={cn(
                      "hover:bg-slate-50/80 transition-colors group cursor-pointer",
                      isSelected ? "bg-orange-50/20" : ""
                    )}
                    onClick={() => onViewSupplier(supplier)}
                  >
                    {/* Checkbox */}
                    <td
                      className="py-3.5 pl-5 pr-3"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={(e) => handleSelectRow(supplier.id, e.target.checked)}
                        className="rounded text-orange-500 focus:ring-orange-400"
                        aria-label={`Select ${supplier.companyName}`}
                      />
                    </td>

                    {/* Company Name & Category */}
                    <td className="py-3.5 px-3 font-medium">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center font-bold text-sm shrink-0">
                          {supplier.companyName.charAt(0)}
                        </div>
                        <div>
                          <div className="font-semibold text-slate-900 group-hover:text-orange-600 transition-colors">
                            {supplier.companyName}
                          </div>
                          <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                            <span>{supplier.category || "Wholesale Distributor"}</span>
                            <span>&bull;</span>
                            <span>{supplier.address.city}</span>
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Contact Person & Phone */}
                    <td className="py-3.5 px-3">
                      <div className="text-slate-800 font-medium">
                        {supplier.contactPerson}
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono">
                        {supplier.phone}
                      </div>
                    </td>

                    {/* Statutory GSTIN with copy */}
                    <td className="py-3.5 px-3" onClick={(e) => e.stopPropagation()}>
                      <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded bg-slate-100 border border-slate-200">
                        <span className="font-mono text-[11px] font-bold text-slate-800 tracking-wider">
                          {supplier.gstin}
                        </span>
                        <button
                          onClick={(e) => copyGstin(e, supplier.gstin)}
                          className="text-slate-400 hover:text-slate-600 transition-colors"
                          title="Copy GSTIN"
                        >
                          {copiedGstin === supplier.gstin ? (
                            <Check className="w-3 h-3 text-emerald-600" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </button>
                      </div>
                    </td>

                    {/* Payment Terms */}
                    <td className="py-3.5 px-3">
                      <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                        {supplier.paymentTerms}
                      </span>
                    </td>

                    {/* Total Purchases */}
                    <td className="py-3.5 px-3 text-right font-medium text-slate-900">
                      {formatCurrency(supplier.totalPurchases)}
                    </td>

                    {/* Pending AP Balance */}
                    <td className="py-3.5 px-3 text-right">
                      {hasPending ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md font-bold text-xs bg-rose-50 text-rose-700 border border-rose-200">
                          {formatCurrency(supplier.pendingBalance)}
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md font-semibold text-[11px] bg-emerald-50 text-emerald-700 border border-emerald-200">
                          Cleared ($0)
                        </span>
                      )}
                    </td>

                    {/* Operational Status */}
                    <td className="py-3.5 px-3 text-center">
                      <span
                        className={cn(
                          "inline-block px-2 py-0.5 rounded-full text-[11px] font-semibold border",
                          supplier.status === "Active"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-slate-100 text-slate-600 border-slate-200"
                        )}
                      >
                        {supplier.status}
                      </span>
                    </td>

                    {/* Action Buttons */}
                    <td
                      className="py-3.5 pl-3 pr-5 text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => onViewSupplier(supplier)}
                          className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                          title="View 360° Profile & Invoices"
                        >
                          <Eye className="w-4 h-4" />
                        </button>

                        {hasPending && (
                          <button
                            onClick={() => onRecordPayment(supplier)}
                            className="p-1.5 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition-colors"
                            title="Disburse Payment"
                          >
                            <CreditCard className="w-4 h-4" />
                          </button>
                        )}

                        <button
                          onClick={() => onEditSupplier(supplier)}
                          className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                          title="Edit Supplier Record"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>

                        <button
                          onClick={() => {
                            if (
                              confirm(
                                `Are you sure you want to delete supplier "${supplier.companyName}"? This action cannot be undone.`
                              )
                            ) {
                              onDeleteSupplier(supplier.id);
                            }
                          }}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                          title="Delete Supplier"
                        >
                          <Trash2 className="w-4 h-4" />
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

      {/* Pagination Footer */}
      <div className="p-4 border-t border-slate-200/80 bg-slate-50/50 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
        <div className="flex items-center gap-2">
          <span>
            Showing {sortedSuppliers.length === 0 ? 0 : (currentPage - 1) * pageSize + 1} to{" "}
            {Math.min(currentPage * pageSize, sortedSuppliers.length)} of{" "}
            {sortedSuppliers.length} suppliers
          </span>
          {selectedIds.size > 0 && (
            <span className="font-semibold text-orange-600">
              ({selectedIds.size} selected)
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span>Rows per page:</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="py-1 px-2 bg-white border border-slate-200 rounded-md text-slate-700 focus:outline-none focus:border-orange-500"
            >
              <option value={5}>5</option>
              <option value={10}>10</option>
              <option value={25}>25</option>
            </select>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
              disabled={currentPage <= 1}
              className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              aria-label="Previous page"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2 font-semibold text-slate-700">
              {currentPage} / {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
              disabled={currentPage >= totalPages}
              className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              aria-label="Next page"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
