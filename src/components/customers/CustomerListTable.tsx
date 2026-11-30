/**
 * @fileoverview Searchable Customer Directory & Accounts Receivable List Table
 * @module components/customers/CustomerListTable
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI Standards v1.2.0 (STANDARDS.md)
 * - Multi-criteria search (name, telephone, email, statutory GSTIN).
 * - Segment filters (Retail, Wholesale, Corporate, VIP), dues status filters.
 * - Interactive action menu for 360-degree profile drawer, payment collection, and profile editing.
 * - Responsive table with horizontal scroll on mobile and tablet viewports.
 *
 * @author Senior Development Team
 */

"use client";

import React, { useState, useMemo } from "react";
import {
  Search,
  Filter,
  MoreVertical,
  UserCheck,
  CreditCard,
  PlusCircle,
  Eye,
  Edit,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Building,
  ShieldCheck,
  Phone,
  Mail,
  AlertCircle,
  UserX,
  FileSpreadsheet,
} from "lucide-react";
import { Customer, CustomerType } from "@/types/customer-management";
import { cn, formatCurrency } from "@/lib/utils";
import { useSystemHealth } from "@/context/SystemHealthContext";
import { ServerOfflineCard } from "@/components/common/ServerOfflineCard";

/**
 * Props for CustomerListTable
 */
export interface CustomerListTableProps {
  /** Array of customer records */
  customers: Customer[];
  /** Callback when user selects customer to view 360-degree drawer */
  onSelectCustomer: (customer: Customer) => void;
  /** Callback when user clicks to edit customer */
  onEditCustomer: (customer: Customer) => void;
  /** Callback when user clicks to record payment on a customer */
  onRecordPayment: (customer: Customer) => void;
  /** Callback to open create new customer modal */
  onAddNewCustomer: () => void;
}

type SortField = "name" | "totalPurchases" | "outstandingBalance" | "createdAt";
type SortOrder = "asc" | "desc";
type DuesFilter = "all" | "withDues" | "zeroDues" | "overLimit";

/**
 * Customer Directory Table Component
 */
export function CustomerListTable({
  customers,
  onSelectCustomer,
  onEditCustomer,
  onRecordPayment,
  onAddNewCustomer,
}: CustomerListTableProps) {
  const { isFullyConnected } = useSystemHealth();
  // --- 1. Filter & Search State ---
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState<CustomerType | "ALL">("ALL");
  const [duesFilter, setDuesFilter] = useState<DuesFilter>("all");

  // --- 2. Sorting State ---
  const [sortField, setSortField] = useState<SortField>("totalPurchases");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");

  // --- 3. Active Action Menu State ---
  const [openActionMenuId, setOpenActionMenuId] = useState<string | null>(null);

  // Close action menus when clicking outside
  const toggleActionMenu = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setOpenActionMenuId((prev) => (prev === id ? null : id));
  };

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortOrder("desc");
    }
  };

  // --- 4. Filtered & Sorted Customers ---
  const filteredCustomers = useMemo(() => {
    return customers.filter((c) => {
      // Search matching: name, mobile, email, gstin, city
      const query = searchQuery.toLowerCase().trim();
      if (query) {
        const matchesName = c.name.toLowerCase().includes(query);
        const matchesMobile = c.mobile.replace(/[^0-9]/g, "").includes(query.replace(/[^0-9]/g, ""));
        const matchesEmail = c.email?.toLowerCase().includes(query);
        const matchesGSTIN = c.gstin?.toLowerCase().includes(query);
        const matchesCity = c.billingAddress?.city?.toLowerCase().includes(query);
        if (!matchesName && !matchesMobile && !matchesEmail && !matchesGSTIN && !matchesCity) {
          return false;
        }
      }

      // Customer type filter
      if (selectedType !== "ALL" && c.customerType !== selectedType) {
        return false;
      }

      // Dues filter
      if (duesFilter === "withDues" && c.outstandingBalance <= 0) return false;
      if (duesFilter === "zeroDues" && c.outstandingBalance > 0) return false;
      if (duesFilter === "overLimit") {
        if (c.creditLimit <= 0 || c.outstandingBalance <= c.creditLimit) return false;
      }

      return true;
    });
  }, [customers, searchQuery, selectedType, duesFilter]);

  const sortedCustomers = useMemo(() => {
    return [...filteredCustomers].sort((a, b) => {
      let result = 0;
      if (sortField === "name") {
        result = a.name.localeCompare(b.name);
      } else if (sortField === "totalPurchases") {
        result = a.totalPurchases - b.totalPurchases;
      } else if (sortField === "outstandingBalance") {
        result = a.outstandingBalance - b.outstandingBalance;
      } else if (sortField === "createdAt") {
        result = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      }
      return sortOrder === "asc" ? result : -result;
    });
  }, [filteredCustomers, sortField, sortOrder]);

  // Badge styling according to customer type
  const typeBadgeStyles: Record<string, string> = {
    Retail: "bg-slate-100 text-slate-700 border-slate-200",
    Wholesale: "bg-blue-50 text-blue-700 border-blue-200",
    Corporate: "bg-purple-50 text-purple-700 border-purple-200",
    VIP: "bg-amber-50 text-amber-700 border-amber-200",
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
      {/* Table Filter Controls Header */}
      <div className="p-4 md:p-5 border-b border-slate-100 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Live Search Input */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by customer name, mobile, GSTIN, or email..."
              className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 bg-slate-50/60 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500 focus:bg-white transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs"
              >
                Clear
              </button>
            )}
          </div>

          {/* Dues Status Filter Buttons */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0 scrollbar-none">
            <button
              onClick={() => setDuesFilter("all")}
              className={cn(
                "px-3 py-1.5 rounded-xl text-xs font-semibold transition-all shrink-0",
                duesFilter === "all"
                  ? "bg-slate-900 text-white shadow-xs"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
              )}
            >
              All ({customers.length})
            </button>
            <button
              onClick={() => setDuesFilter("withDues")}
              className={cn(
                "px-3 py-1.5 rounded-xl text-xs font-semibold transition-all shrink-0 flex items-center gap-1",
                duesFilter === "withDues"
                  ? "bg-amber-500 text-white shadow-xs"
                  : "bg-amber-50 text-amber-700 hover:bg-amber-100/70"
              )}
            >
              <span>With Dues</span>
              <span className="text-[10px] px-1.5 py-0.2 bg-white/30 rounded-full">
                {customers.filter((c) => c.outstandingBalance > 0).length}
              </span>
            </button>
            <button
              onClick={() => setDuesFilter("overLimit")}
              className={cn(
                "px-3 py-1.5 rounded-xl text-xs font-semibold transition-all shrink-0 flex items-center gap-1",
                duesFilter === "overLimit"
                  ? "bg-rose-600 text-white shadow-xs"
                  : "bg-rose-50 text-rose-700 hover:bg-rose-100/70"
              )}
            >
              <span>Exceeds Limit</span>
              <span className="text-[10px] px-1.5 py-0.2 bg-white/30 rounded-full">
                {customers.filter((c) => c.creditLimit > 0 && c.outstandingBalance > c.creditLimit).length}
              </span>
            </button>
            <button
              onClick={() => setDuesFilter("zeroDues")}
              className={cn(
                "px-3 py-1.5 rounded-xl text-xs font-semibold transition-all shrink-0",
                duesFilter === "zeroDues"
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100/70"
              )}
            >
              Zero Balance
            </button>
          </div>
        </div>

        {/* Customer Type Tabs Strip */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
          <div className="flex items-center gap-1 overflow-x-auto scrollbar-none">
            <span className="text-slate-400 font-semibold mr-2 flex items-center gap-1">
              <Filter className="w-3.5 h-3.5" />
              Tier:
            </span>
            {(["ALL", "Retail", "Wholesale", "Corporate", "VIP"] as const).map((type) => (
              <button
                key={type}
                onClick={() => setSelectedType(type)}
                className={cn(
                  "px-3 py-1 rounded-lg font-semibold transition-colors shrink-0",
                  selectedType === type
                    ? "bg-orange-50 text-orange-600 border border-orange-200"
                    : "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                )}
              >
                {type === "ALL" ? "All Tiers" : type}
              </button>
            ))}
          </div>

          <div className="text-slate-400 text-[11px] hidden sm:block">
            Showing <span className="font-semibold text-slate-700">{sortedCustomers.length}</span> of{" "}
            <span className="font-semibold text-slate-700">{customers.length}</span> registered
          </div>
        </div>
      </div>

      {/* Main Table View */}
      <div className="overflow-x-auto scrollbar-thin scrollbar-thumb-slate-200">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50/70 border-b border-slate-200/80 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              {/* Customer Column */}
              <th
                onClick={() => handleSort("name")}
                className="py-3 px-4 sm:px-6 cursor-pointer hover:text-slate-900 select-none"
              >
                <div className="flex items-center gap-1.5">
                  <span>Customer & Contact</span>
                  {sortField === "name" ? (
                    sortOrder === "asc" ? (
                      <ArrowUp className="w-3 h-3 text-orange-500" />
                    ) : (
                      <ArrowDown className="w-3 h-3 text-orange-500" />
                    )
                  ) : (
                    <ArrowUpDown className="w-3 h-3 text-slate-300" />
                  )}
                </div>
              </th>

              {/* Segment & GSTIN */}
              <th className="py-3 px-4">Segment / GSTIN</th>

              {/* Lifetime Spend Column */}
              <th
                onClick={() => handleSort("totalPurchases")}
                className="py-3 px-4 cursor-pointer hover:text-slate-900 select-none text-right"
              >
                <div className="flex items-center justify-end gap-1.5">
                  <span>Lifetime Spend</span>
                  {sortField === "totalPurchases" ? (
                    sortOrder === "asc" ? (
                      <ArrowUp className="w-3 h-3 text-orange-500" />
                    ) : (
                      <ArrowDown className="w-3 h-3 text-orange-500" />
                    )
                  ) : (
                    <ArrowUpDown className="w-3 h-3 text-slate-300" />
                  )}
                </div>
              </th>

              {/* Outstanding Dues Column */}
              <th
                onClick={() => handleSort("outstandingBalance")}
                className="py-3 px-4 cursor-pointer hover:text-slate-900 select-none text-right"
              >
                <div className="flex items-center justify-end gap-1.5">
                  <span>Outstanding Dues</span>
                  {sortField === "outstandingBalance" ? (
                    sortOrder === "asc" ? (
                      <ArrowUp className="w-3 h-3 text-orange-500" />
                    ) : (
                      <ArrowDown className="w-3 h-3 text-orange-500" />
                    )
                  ) : (
                    <ArrowUpDown className="w-3 h-3 text-slate-300" />
                  )}
                </div>
              </th>

              {/* Credit Limit & Utilization */}
              <th className="py-3 px-4">Credit Limit</th>

              {/* Status */}
              <th className="py-3 px-4 text-center">Status</th>

              {/* Actions */}
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {sortedCustomers.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-0">
                  {!isFullyConnected ? (
                    <ServerOfflineCard entityName="customers" />
                  ) : (
                    <div className="py-12 text-center">
                      <div className="max-w-xs mx-auto space-y-3">
                        <div className="w-12 h-12 rounded-2xl bg-orange-50 text-orange-500 flex items-center justify-center mx-auto">
                          <UserX className="w-6 h-6" />
                        </div>
                        <div className="text-sm font-bold text-slate-800">
                          No Customers Found
                        </div>
                        <p className="text-xs text-slate-500">
                          No customer records match your current filter parameters. Try clearing search or register a new customer profile.
                        </p>
                        <button
                          onClick={onAddNewCustomer}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-semibold text-xs shadow-xs transition-colors"
                        >
                          <PlusCircle className="w-4 h-4" />
                          <span>+ Add New Customer</span>
                        </button>
                      </div>
                    </div>
                  )}
                </td>
              </tr>
            ) : (
              sortedCustomers.map((customer) => {
                const isOverLimit =
                  customer.creditLimit > 0 && customer.outstandingBalance > customer.creditLimit;
                const creditUtilization =
                  customer.creditLimit > 0
                    ? Math.min(100, (customer.outstandingBalance / customer.creditLimit) * 100)
                    : 0;

                return (
                  <tr
                    key={customer.id}
                    className="hover:bg-slate-50/80 transition-colors group cursor-pointer"
                    onClick={() => onSelectCustomer(customer)}
                  >
                    {/* Customer & Contact */}
                    <td className="py-3.5 px-4 sm:px-6">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-orange-50 text-orange-600 border border-orange-100 flex items-center justify-center font-bold text-xs shrink-0 group-hover:bg-orange-500 group-hover:text-white transition-colors">
                          {customer.name
                            .split(" ")
                            .map((n) => n[0])
                            .slice(0, 2)
                            .join("")
                            .toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 group-hover:text-orange-600 transition-colors truncate">
                            {customer.name}
                          </div>
                          <div className="text-[11px] text-slate-500 flex items-center gap-2 mt-0.5 truncate">
                            <span className="flex items-center gap-1">
                              <Phone className="w-3 h-3 text-slate-400" />
                              {customer.mobile}
                            </span>
                            {customer.email && (
                              <span className="hidden sm:inline text-slate-400">
                                • {customer.email}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Segment & GSTIN */}
                    <td className="py-3.5 px-4">
                      <div className="space-y-1">
                        <span
                          className={cn(
                            "inline-block px-2 py-0.5 rounded-md text-[10px] font-bold border",
                            typeBadgeStyles[customer.customerType] || "bg-slate-100 text-slate-700"
                          )}
                        >
                          {customer.customerType}
                        </span>
                        {customer.gstin ? (
                          <div className="font-mono text-[10px] text-slate-500 flex items-center gap-1">
                            <ShieldCheck className="w-3 h-3 text-emerald-600" />
                            <span>{customer.gstin}</span>
                          </div>
                        ) : (
                          <div className="text-[10px] text-slate-400">Non-GST Retail</div>
                        )}
                      </div>
                    </td>

                    {/* Lifetime Spend */}
                    <td className="py-3.5 px-4 text-right">
                      <span className="font-bold text-slate-900 text-xs">
                        {formatCurrency(customer.totalPurchases)}
                      </span>
                      <div className="text-[10px] text-slate-400">Gross spend</div>
                    </td>

                    {/* Outstanding Dues */}
                    <td className="py-3.5 px-4 text-right">
                      <div
                        className={cn(
                          "font-extrabold text-xs",
                          customer.outstandingBalance > 0
                            ? isOverLimit
                              ? "text-rose-600 flex items-center justify-end gap-1"
                              : "text-amber-600"
                            : "text-emerald-600"
                        )}
                      >
                        {isOverLimit && <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />}
                        <span>{formatCurrency(customer.outstandingBalance, true)}</span>
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {customer.outstandingBalance > 0
                          ? isOverLimit
                            ? "Over credit limit"
                            : "Due on terms"
                          : "Settled"}
                      </div>
                    </td>

                    {/* Credit Limit & Bar */}
                    <td className="py-3.5 px-4">
                      {customer.creditLimit > 0 ? (
                        <div className="space-y-1 min-w-[100px]">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-semibold text-slate-700">
                              {formatCurrency(customer.creditLimit)}
                            </span>
                            <span className="text-[10px] text-slate-400 font-mono">
                              {Math.round(creditUtilization)}%
                            </span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                            <div
                              style={{ width: `${creditUtilization}%` }}
                              className={cn(
                                "h-full rounded-full transition-all",
                                isOverLimit
                                  ? "bg-rose-500"
                                  : creditUtilization > 60
                                  ? "bg-amber-400"
                                  : "bg-emerald-500"
                              )}
                            />
                          </div>
                        </div>
                      ) : (
                        <span className="text-[11px] text-slate-400">No Credit (Cash)</span>
                      )}
                    </td>

                    {/* Status */}
                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={cn(
                          "inline-block px-2 py-0.5 rounded-full text-[10px] font-bold",
                          customer.status === "Active"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-slate-100 text-slate-600"
                        )}
                      >
                        {customer.status}
                      </span>
                    </td>

                    {/* Actions Menu */}
                    <td className="py-3.5 px-4 text-right">
                      <div className="relative inline-flex items-center justify-end gap-1">
                        {/* Quick Action: Record Payment if dues exist */}
                        {customer.outstandingBalance > 0 && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onRecordPayment(customer);
                            }}
                            className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-orange-50 text-orange-600 hover:bg-orange-500 hover:text-white transition-colors"
                            title="Record Payment"
                          >
                            <CreditCard className="w-3 h-3" />
                            <span>Pay</span>
                          </button>
                        )}

                        {/* View 360 Profile Button */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectCustomer(customer);
                          }}
                          className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors"
                          title="View 360° Profile"
                        >
                          <Eye className="w-4 h-4" />
                        </button>

                        {/* Action Dropdown Toggle */}
                        <div className="relative">
                          <button
                            type="button"
                            onClick={(e) => toggleActionMenu(customer.id, e)}
                            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors"
                            aria-label="Actions menu"
                          >
                            <MoreVertical className="w-4 h-4" />
                          </button>

                          {/* Action Menu Popover */}
                          {openActionMenuId === customer.id && (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className="absolute right-0 top-full mt-1 z-30 w-44 bg-white rounded-xl shadow-lg border border-slate-200 py-1 text-left text-xs animate-in fade-in duration-150"
                            >
                              <button
                                onClick={() => {
                                  setOpenActionMenuId(null);
                                  onSelectCustomer(customer);
                                }}
                                className="w-full flex items-center gap-2 px-3 py-2 text-slate-700 hover:bg-slate-50 transition-colors font-medium"
                              >
                                <Eye className="w-3.5 h-3.5 text-slate-400" />
                                <span>360° Profile View</span>
                              </button>
                              <button
                                onClick={() => {
                                  setOpenActionMenuId(null);
                                  onEditCustomer(customer);
                                }}
                                className="w-full flex items-center gap-2 px-3 py-2 text-slate-700 hover:bg-slate-50 transition-colors font-medium"
                              >
                                <Edit className="w-3.5 h-3.5 text-slate-400" />
                                <span>Edit Profile</span>
                              </button>
                              {customer.outstandingBalance > 0 && (
                                <button
                                  onClick={() => {
                                    setOpenActionMenuId(null);
                                    onRecordPayment(customer);
                                  }}
                                  className="w-full flex items-center gap-2 px-3 py-2 text-orange-600 hover:bg-orange-50 transition-colors font-semibold border-t border-slate-100"
                                >
                                  <CreditCard className="w-3.5 h-3.5 text-orange-500" />
                                  <span>Record Payment</span>
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Table Footer with Summary */}
      <div className="p-4 border-t border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500">
        <div>
          Showing {sortedCustomers.length} of {customers.length} total customer accounts
        </div>
        <div className="flex items-center gap-3">
          <span>
            Total Filtered Dues:{" "}
            <span className="font-bold text-slate-800">
              {formatCurrency(
                sortedCustomers.reduce((acc, c) => acc + c.outstandingBalance, 0),
                true
              )}
            </span>
          </span>
        </div>
      </div>
    </div>
  );
}
