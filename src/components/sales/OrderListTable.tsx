/**
 * @fileoverview Order List Table with multi-tab filtering, status badges, and action triggers
 * @module components/sales/OrderListTable
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI Standards v1.2.0 (STANDARDS.md)
 * - Multi-tab table (All Sales, Pending, Completed, Cancelled, Sales Returns)
 * - Status badges, customer profile, scheduled delivery date, payment status
 * - One-click "Convert to Invoice", "Cancel with Stock Reversal", and "Process Return"
 * - Fully responsive across mobile (<768px), tablet (768-1024px), desktop (>1024px)
 *
 * @author Senior Development Team
 */

"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Search,
  Filter,
  FileCheck,
  Eye,
  Ban,
  Pencil,
  RotateCcw,
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  XCircle,
  Truck,
  PackageCheck,
  Receipt,
  User,
  Building,
  CreditCard,
  ArrowUpDown,
  MoreVertical,
  Check,
  ExternalLink,
  ShieldAlert,
  ShoppingBag,
  ChevronDown,
  Download,
  X,
} from "lucide-react";
import {
  Order,
  OrderStatus,
  OrderType,
  PaymentStatus,
  SalesReturn,
} from "@/types/sales-management";
import type { ReturnRecord } from "@/lib/services/returnService";
import { generateReturnBillPdf } from "@/lib/pdf/generateInvoicePdf";
import { formatCurrency, cn } from "@/lib/utils";
import { useSystemHealth } from "@/context/SystemHealthContext";
import { ServerOfflineCard } from "@/components/common/ServerOfflineCard";

export interface OrderListTableProps {
  /** Master list of all orders */
  orders: Order[];
  /** Master list of sales returns */
  returns: SalesReturn[];
  /** Active primary tab */
  activeTab: "all" | "pending" | "completed" | "cancelled" | "returns";
  /** Callback when user changes tab */
  onTabChange: (tab: "all" | "pending" | "completed" | "cancelled" | "returns") => void;
  /** Callback to view order details */
  onViewOrder: (order: Order) => void;
  /** Callback to convert pending order to invoice */
  onConvertToInvoice: (orderId: string) => void;
  /** Callback to initiate order cancellation */
  onCancelOrder: (order: Order) => void;
  /** Callback to initiate sales return */
  onProcessReturn: (order: Order) => void;
  /** Callback to download bill PDF for completed order */
  onDownloadBill?: (order: Order) => void;
  /** Detailed Firestore return records for bill selection */
  firestoreReturns?: ReturnRecord[];
  /** Callback to create a new order */
  onNewOrder: () => void;
}

/**
 * Order List Table Component
 */
export function OrderListTable({
  orders,
  returns,
  activeTab,
  onTabChange,
  onViewOrder,
  onConvertToInvoice,
  onCancelOrder,
  onProcessReturn,
  onDownloadBill,
  firestoreReturns = [],
  onNewOrder,
}: OrderListTableProps) {
  const { isFullyConnected } = useSystemHealth();
  // --- 1. Filter & Search State ---
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<OrderType | "all">("all");
  const [paymentFilter, setPaymentFilter] = useState<PaymentStatus | "all">("all");
  const [sortField, setSortField] = useState<"date" | "amount" | "orderNumber">("date");
  const [sortAsc, setSortAsc] = useState(false);
  const [billPickerOrder, setBillPickerOrder] = useState<Order | null>(null);

  // --- 2. Tab Counts Computation ---
  const counts = useMemo(() => {
    return {
      all: orders.length,
      pending: orders.filter((o) => o.status === "pending" || o.status === "processing" || o.status === "packed" || o.status === "dispatched").length,
      completed: orders.filter((o) => o.status === "completed").length,
      cancelled: orders.filter((o) => o.status === "cancelled").length,
      returns: returns.length,
    };
  }, [orders, returns]);

  const returnedQtyByOrder = useMemo(() => {
    const map = new Map<string, Map<string, number>>();
    for (const ret of returns) {
      let itemMap = map.get(ret.orderId);
      if (!itemMap) {
        itemMap = new Map<string, number>();
        map.set(ret.orderId, itemMap);
      }
      for (const it of ret.items || []) {
        itemMap.set(it.productId, (itemMap.get(it.productId) || 0) + (it.quantityReturned || 0));
      }
    }
    return map;
  }, [returns]);

  const returnRecordsByOrder = useMemo(() => {
    const map = new Map<string, ReturnRecord[]>();
    for (const r of firestoreReturns) {
      if (!r.referenceId) continue;
      const list = map.get(r.referenceId) || [];
      list.push(r);
      map.set(r.referenceId, list);
    }
    return map;
  }, [firestoreReturns]);

  // --- 3. Filtered Orders Computation ---
  const filteredOrders = useMemo(() => {
    return orders
      .filter((order) => {
        // Tab filtering
        if (activeTab === "pending") {
          const isPending =
            order.status === "pending" ||
            order.status === "processing" ||
            order.status === "packed" ||
            order.status === "dispatched";
          if (!isPending) return false;
        } else if (activeTab === "completed") {
          if (order.status !== "completed") return false;
        } else if (activeTab === "cancelled") {
          if (order.status !== "cancelled") return false;
        }

        // Type filter
        if (typeFilter !== "all" && order.orderType !== typeFilter) {
          return false;
        }

        // Payment status filter
        if (paymentFilter !== "all" && order.paymentStatus !== paymentFilter) {
          return false;
        }

        // Text search
        if (searchQuery.trim()) {
          const query = searchQuery.toLowerCase();
          const matchOrderNo = order.orderNumber.toLowerCase().includes(query);
          const matchInvoiceNo = order.invoiceNumber?.toLowerCase().includes(query);
          const matchCustomer = order.customer.name.toLowerCase().includes(query);
          const matchCompany = order.customer.company?.toLowerCase().includes(query);
          const matchPhone = order.customer.phone.includes(query);
          if (!matchOrderNo && !matchInvoiceNo && !matchCustomer && !matchCompany && !matchPhone) {
            return false;
          }
        }

        return true;
      })
      .sort((a, b) => {
        if (sortField === "date") {
          const diff = new Date(b.orderDate).getTime() - new Date(a.orderDate).getTime();
          return sortAsc ? -diff : diff;
        }
        if (sortField === "amount") {
          const diff = b.totalAmount - a.totalAmount;
          return sortAsc ? -diff : diff;
        }
        if (sortField === "orderNumber") {
          return sortAsc
            ? a.orderNumber.localeCompare(b.orderNumber)
            : b.orderNumber.localeCompare(a.orderNumber);
        }
        return 0;
      });
  }, [orders, activeTab, typeFilter, paymentFilter, searchQuery, sortField, sortAsc]);

  // --- 4. Filtered Returns Computation ---
  const filteredReturns = useMemo(() => {
    if (activeTab !== "returns") return [];
    return returns.filter((ret) => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        ret.returnNumber.toLowerCase().includes(q) ||
        ret.orderNumber.toLowerCase().includes(q) ||
        ret.customer.name.toLowerCase().includes(q)
      );
    });
  }, [returns, activeTab, searchQuery]);

  // Format Helper for Dates
  const formatDate = (isoString?: string) => {
    if (!isoString) return "N/A";
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    } catch {
      return isoString;
    }
  };

  // Helper for Order Type Badges
  const renderOrderTypeBadge = (type: OrderType) => {
    switch (type) {
      case "advance_booking":
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200/60">
            Advance Booking
          </span>
        );
      case "b2b_wholesale":
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-indigo-50 text-indigo-700 border border-indigo-200/60">
            B2B Wholesale
          </span>
        );
      case "online":
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-sky-50 text-sky-700 border border-sky-200/60">
            Online Order
          </span>
        );
      case "phone_booking":
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-purple-50 text-purple-700 border border-purple-200/60">
            Phone Booking
          </span>
        );
      case "walk_in":
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200">
            Walk-in POS
          </span>
        );
    }
  };

  // Helper for Status Badge
  const renderStatusBadge = (status: OrderStatus) => {
    switch (status) {
      case "pending":
      case "processing":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
            Pending Dispatch
          </span>
        );
      case "packed":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
            <PackageCheck className="w-3.5 h-3.5 text-blue-600" />
            Packed
          </span>
        );
      case "dispatched":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-cyan-50 text-cyan-700 border border-cyan-200">
            <Truck className="w-3.5 h-3.5 text-cyan-600" />
            Dispatched
          </span>
        );
      case "delivered":
      case "completed":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            Completed
          </span>
        );
      case "cancelled":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
            <XCircle className="w-3.5 h-3.5 text-rose-600" />
            Cancelled
          </span>
        );
      case "returned":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200">
            <RotateCcw className="w-3.5 h-3.5 text-purple-600" />
            Returned
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-slate-100 text-slate-600">
            {status}
          </span>
        );
    }
  };

  // Helper for Payment Status Badge
  const renderPaymentBadge = (paymentStatus: PaymentStatus, balanceDue: number) => {
    switch (paymentStatus) {
      case "paid":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200/60">
            <Check className="w-3 h-3 text-emerald-600" />
            Paid in Full
          </span>
        );
      case "partially_paid":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200/60">
            <CreditCard className="w-3 h-3 text-amber-600" />
            Deposit Paid ({formatCurrency(balanceDue)} due)
          </span>
        );
      case "unpaid":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-rose-50 text-rose-700 border border-rose-200/60">
            <AlertCircle className="w-3 h-3 text-rose-600" />
            Unpaid
          </span>
        );
      case "refunded":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200">
            Refunded
          </span>
        );
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
      {/* --- Tab Navigation Bar --- */}
      <div className="border-b border-slate-200 bg-slate-50/50 px-4 md:px-6 pt-3">
        <div className="flex items-center justify-between overflow-x-auto no-scrollbar gap-2">
          <div className="flex items-center space-x-1 sm:space-x-2">
            {/* All Orders */}
            <button
              onClick={() => onTabChange("all")}
              className={cn(
                "flex items-center gap-2 px-3.5 py-2.5 text-sm font-semibold border-b-2 transition-all whitespace-nowrap",
                activeTab === "all"
                  ? "border-orange-500 text-orange-600 bg-white rounded-t-lg shadow-xs"
                  : "border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300"
              )}
            >
              All Sales & Orders
              <span
                className={cn(
                  "px-2 py-0.5 rounded-full text-xs font-bold",
                  activeTab === "all"
                    ? "bg-orange-100 text-orange-700"
                    : "bg-slate-200/80 text-slate-600"
                )}
              >
                {counts.all}
              </span>
            </button>

            {/* Pending */}
            <button
              onClick={() => onTabChange("pending")}
              className={cn(
                "flex items-center gap-2 px-3.5 py-2.5 text-sm font-semibold border-b-2 transition-all whitespace-nowrap",
                activeTab === "pending"
                  ? "border-amber-500 text-amber-700 bg-white rounded-t-lg shadow-xs"
                  : "border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300"
              )}
            >
              Pending Orders
              <span
                className={cn(
                  "px-2 py-0.5 rounded-full text-xs font-bold",
                  activeTab === "pending"
                    ? "bg-amber-100 text-amber-800"
                    : "bg-slate-200/80 text-slate-600"
                )}
              >
                {counts.pending}
              </span>
            </button>

            {/* Completed */}
            <button
              onClick={() => onTabChange("completed")}
              className={cn(
                "flex items-center gap-2 px-3.5 py-2.5 text-sm font-semibold border-b-2 transition-all whitespace-nowrap",
                activeTab === "completed"
                  ? "border-emerald-500 text-emerald-700 bg-white rounded-t-lg shadow-xs"
                  : "border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300"
              )}
            >
              Completed / Invoiced
              <span
                className={cn(
                  "px-2 py-0.5 rounded-full text-xs font-bold",
                  activeTab === "completed"
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-slate-200/80 text-slate-600"
                )}
              >
                {counts.completed}
              </span>
            </button>

            {/* Cancelled */}
            <button
              onClick={() => onTabChange("cancelled")}
              className={cn(
                "flex items-center gap-2 px-3.5 py-2.5 text-sm font-semibold border-b-2 transition-all whitespace-nowrap",
                activeTab === "cancelled"
                  ? "border-rose-500 text-rose-700 bg-white rounded-t-lg shadow-xs"
                  : "border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300"
              )}
            >
              Cancelled
              <span
                className={cn(
                  "px-2 py-0.5 rounded-full text-xs font-bold",
                  activeTab === "cancelled"
                    ? "bg-rose-100 text-rose-800"
                    : "bg-slate-200/80 text-slate-600"
                )}
              >
                {counts.cancelled}
              </span>
            </button>

            {/* Sales Returns */}
            <button
              onClick={() => onTabChange("returns")}
              className={cn(
                "flex items-center gap-2 px-3.5 py-2.5 text-sm font-semibold border-b-2 transition-all whitespace-nowrap",
                activeTab === "returns"
                  ? "border-purple-500 text-purple-700 bg-white rounded-t-lg shadow-xs"
                  : "border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300"
              )}
            >
              Sales Returns
              <span
                className={cn(
                  "px-2 py-0.5 rounded-full text-xs font-bold",
                  activeTab === "returns"
                    ? "bg-purple-100 text-purple-800"
                    : "bg-slate-200/80 text-slate-600"
                )}
              >
                {counts.returns}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* --- Filter & Action Controls Bar --- */}
      <div className="p-4 md:px-6 bg-white border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Search Input */}
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder={
              activeTab === "returns"
                ? "Search return #, order #, or customer..."
                : "Search by order #, invoice #, customer name, phone..."
            }
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-colors"
          />
        </div>

        {/* Dropdown Filters (only for Orders tabs) */}
        {activeTab !== "returns" && (
          <div className="flex items-center flex-wrap gap-2.5">
            {/* Order Type Dropdown */}
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-medium text-slate-500 hidden sm:inline">Channel:</span>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as OrderType | "all")}
                className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
              >
                <option value="all">All Channels</option>
                <option value="walk_in">Walk-in POS</option>
                <option value="advance_booking">Advance Booking</option>
                <option value="online">Online Delivery</option>
                <option value="phone_booking">Phone Booking</option>
                <option value="b2b_wholesale">B2B Wholesale</option>
              </select>
            </div>

            {/* Payment Filter Dropdown */}
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-medium text-slate-500 hidden sm:inline">Payment:</span>
              <select
                value={paymentFilter}
                onChange={(e) => setPaymentFilter(e.target.value as PaymentStatus | "all")}
                className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
              >
                <option value="all">All Payments</option>
                <option value="paid">Paid in Full</option>
                <option value="partially_paid">Partially Paid</option>
                <option value="unpaid">Unpaid</option>
                <option value="refunded">Refunded</option>
              </select>
            </div>

            {/* Sort Toggle */}
            <button
              onClick={() => {
                if (sortField === "date") setSortAsc(!sortAsc);
                else {
                  setSortField("date");
                  setSortAsc(false);
                }
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors"
            >
              <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
              <span>{sortAsc ? "Oldest First" : "Newest First"}</span>
            </button>
          </div>
        )}
      </div>

      {/* --- Table View: Orders vs Returns --- */}
      {activeTab === "returns" ? (
        /* ================= SALES RETURNS TABLE ================= */
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200/80 bg-slate-50/70 text-xs font-semibold text-slate-500 tracking-wide uppercase">
                <th className="py-3.5 px-4 md:px-6">Return # & Date</th>
                <th className="py-3.5 px-4">Original Order</th>
                <th className="py-3.5 px-4">Customer</th>
                <th className="py-3.5 px-4">Returned Items & Condition</th>
                <th className="py-3.5 px-4">Refund Amount</th>
                <th className="py-3.5 px-4">Settlement Mode</th>
                <th className="py-3.5 px-4 md:px-6 text-right">Inventory Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredReturns.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <RotateCcw className="w-10 h-10 mx-auto text-slate-300 mb-2 stroke-[1.5]" />
                    <p className="font-medium text-slate-600">No sales return records found</p>
                    <p className="text-xs text-slate-400 mt-1">
                      Returns processed for completed orders will appear here with condition grading.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredReturns.map((ret) => (
                  <tr key={ret.id} className="hover:bg-slate-50/80 transition-colors">
                    {/* Return Number & Date */}
                    <td className="py-4 px-4 md:px-6">
                      <div className="flex flex-col">
                        <span className="font-mono font-bold text-slate-900 text-sm">
                          {ret.returnNumber}
                        </span>
                        <span className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                          <Calendar className="w-3 h-3" />
                          {formatDate(ret.returnDate)}
                        </span>
                      </div>
                    </td>

                    {/* Original Order */}
                    <td className="py-4 px-4">
                      <span className="font-mono text-xs font-semibold text-orange-600 bg-orange-50 px-2 py-0.5 rounded border border-orange-200/50">
                        {ret.orderNumber}
                      </span>
                    </td>

                    {/* Customer */}
                    <td className="py-4 px-4">
                      <div className="flex flex-col">
                        <span className="font-semibold text-slate-800 text-sm">
                          {ret.customer.name}
                        </span>
                        <span className="text-xs text-slate-400">{ret.customer.phone}</span>
                      </div>
                    </td>

                    {/* Returned Items & Condition */}
                    <td className="py-4 px-4 max-w-xs">
                      <div className="space-y-1">
                        {ret.items.map((item, idx) => (
                          <div key={idx} className="flex items-center gap-1.5 text-xs">
                            <span className="font-medium text-slate-700 truncate">
                              {item.quantityReturned}x {item.name}
                            </span>
                            {item.condition === "resellable" ? (
                              <span className="px-1.5 py-0.5 text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 rounded">
                                Resellable
                              </span>
                            ) : (
                              <span className="px-1.5 py-0.5 text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200 rounded">
                                Damaged/RMA
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    </td>

                    {/* Refund Amount */}
                    <td className="py-4 px-4">
                      <span className="font-bold text-slate-900 text-sm">
                        {formatCurrency(ret.netRefundAmount, true)}
                      </span>
                    </td>

                    {/* Settlement Mode */}
                    <td className="py-4 px-4">
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 capitalize bg-slate-100 px-2 py-0.5 rounded">
                        {ret.refundMethod.replace("_", " ")}
                      </span>
                    </td>

                    {/* Inventory Action */}
                    <td className="py-4 px-4 md:px-6 text-right">
                      {ret.restockedToInventory ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          Restocked to Ledger
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200">
                          <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
                          Quarantined / Damaged
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : (
        /* ================= ORDERS TABLE ================= */
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200/80 bg-slate-50/70 text-xs font-semibold text-slate-500 tracking-wide uppercase">
                <th className="py-3.5 px-4 md:px-6">Order & Invoice #</th>
                <th className="py-3.5 px-4">Customer</th>
                <th className="py-3.5 px-4">Schedule</th>
                <th className="py-3.5 px-4">Items</th>
                <th className="py-3.5 px-4">Financials</th>
                <th className="py-3.5 px-4">Payment</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 md:px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-0">
                    {!isFullyConnected ? (
                      <ServerOfflineCard entityName="sales orders" />
                    ) : (
                      <div className="py-14 text-center">
                        <div className="max-w-xs mx-auto space-y-2">
                          <div className="w-12 h-12 rounded-full bg-orange-50 text-orange-500 flex items-center justify-center mx-auto">
                            <ShoppingBag className="w-6 h-6 stroke-[1.5]" />
                          </div>
                          <h4 className="font-semibold text-slate-800 text-base">No orders found</h4>
                          <p className="text-xs text-slate-400">
                            {searchQuery
                              ? "Try adjusting your search criteria or channel filters."
                              : "There are currently no orders under this filter category."}
                          </p>
                          <button
                            onClick={onNewOrder}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors mt-2"
                          >
                            Create New Order
                          </button>
                        </div>
                      </div>
                    )}
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => {
                  const isPending =
                    order.status === "pending" ||
                    order.status === "processing" ||
                    order.status === "packed" ||
                    order.status === "dispatched";
                  const isCompleted = order.status === "completed";
                  const totalItemsQty = order.items.reduce((acc, i) => acc + i.quantity, 0);

                  return (
                    <tr
                      key={order.id}
                      className="hover:bg-slate-50/80 transition-colors group cursor-pointer"
                      onClick={() => onViewOrder(order)}
                    >
                      {/* Order & Invoice # */}
                      <td className="py-4 px-4 md:px-6" onClick={(e) => e.stopPropagation()}>
                        <div className="flex flex-col gap-1">
                          <button
                            onClick={() => onViewOrder(order)}
                            className="font-mono font-bold text-slate-900 text-sm hover:text-orange-600 text-left transition-colors flex items-center gap-1.5"
                          >
                            {order.orderNumber}
                          </button>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {renderOrderTypeBadge(order.orderType)}
                            {order.invoiceNumber && (
                              <span className="inline-flex items-center gap-0.5 text-[11px] font-mono font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200/50">
                                <Receipt className="w-3 h-3 text-emerald-600" />
                                {order.invoiceNumber}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Customer */}
                      <td className="py-4 px-4">
                        <div className="flex flex-col">
                          <span className="font-semibold text-slate-900 text-sm flex items-center gap-1">
                            {order.customer.name}
                          </span>
                          {order.customer.company && (
                            <span className="text-xs text-indigo-600 font-medium flex items-center gap-1">
                              <Building className="w-3 h-3" />
                              {order.customer.company}
                            </span>
                          )}
                          <span className="text-xs text-slate-400">{order.customer.phone}</span>
                        </div>
                      </td>

                      {/* Date & Delivery Schedule */}
                      <td className="py-4 px-4">
                        <div className="flex flex-col text-xs text-slate-600 space-y-0.5">
                          <div className="flex items-center gap-1 text-slate-500">
                            <Calendar className="w-3.5 h-3.5 text-slate-400" />
                            <span>Booked: {formatDate(order.orderDate)}</span>
                          </div>
                          {order.deliveryDate && (
                            <div className="flex items-center gap-1 font-medium text-slate-700">
                              <Clock className="w-3.5 h-3.5 text-orange-500" />
                              <span>Due: {formatDate(order.deliveryDate)}</span>
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Items */}
                      <td className="py-4 px-4">
                        <div className="flex flex-col text-xs">
                          <span className="font-semibold text-slate-800">
                            {totalItemsQty} {totalItemsQty === 1 ? "unit" : "units"}
                          </span>
                          <span className="text-slate-400 truncate max-w-[140px]" title={order.items[0]?.name}>
                            {order.items[0]?.name}
                            {order.items.length > 1 && ` +${order.items.length - 1} more`}
                          </span>
                        </div>
                      </td>

                      {/* Financials (Total & Deposit) */}
                      <td className="py-4 px-4">
                        <div className="flex flex-col">
                          <span className="font-bold text-slate-900 text-sm">
                            {formatCurrency(order.totalAmount, true)}
                          </span>
                          {order.depositAmount > 0 && order.balanceDue > 0 && (
                            <span className="text-[11px] font-medium text-amber-600">
                              Deposit: {formatCurrency(order.depositAmount)}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Payment Status */}
                      <td className="py-4 px-4">
                        {renderPaymentBadge(order.paymentStatus, order.balanceDue)}
                      </td>

                      {/* Status */}
                      <td className="py-4 px-4">{renderStatusBadge(order.status)}</td>

                      {/* Actions */}
                      <td className="py-4 px-4 md:px-6 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Complete Order (Pending only) */}
                          {isPending && (
                            <button
                              onClick={() => onConvertToInvoice(order.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
                              title="Mark Order as Completed"
                            >
                              <FileCheck className="w-3.5 h-3.5" />
                              <span className="hidden xl:inline">Complete</span>
                            </button>
                          )}

                          {/* Bill PDF & Process Return (Completed only) */}
                          {isCompleted && (
                            <>
                              {onDownloadBill && (() => {
                                const orderReturnBills = returnRecordsByOrder.get(order.id) || [];
                                const hasReturns = orderReturnBills.length > 0;
                                return (
                                  <button
                                    onClick={() => {
                                      if (hasReturns) {
                                        setBillPickerOrder(order);
                                      } else {
                                        onDownloadBill(order);
                                      }
                                    }}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg text-xs font-semibold transition-colors"
                                    title={
                                      hasReturns
                                        ? `Select Invoice or Return Bill (${orderReturnBills.length} return bill${orderReturnBills.length > 1 ? "s" : ""})`
                                        : "Download Tax Invoice PDF"
                                    }
                                  >
                                    <Receipt className="w-3.5 h-3.5" />
                                    <span className="hidden xl:inline">Bill</span>
                                    {hasReturns && <ChevronDown className="w-3 h-3" />}
                                  </button>
                                );
                              })()}
                              <button
                                onClick={() => onProcessReturn(order)}
                                disabled={
                                  !order.items.some(
                                    (it) =>
                                      it.quantity -
                                        (returnedQtyByOrder.get(order.id)?.get(it.productId) || 0) >
                                      0
                                  )
                                }
                                className="inline-flex items-center gap-1 px-2 py-1.5 bg-purple-50 hover:bg-purple-100 disabled:opacity-50 disabled:cursor-not-allowed text-purple-700 border border-purple-200 rounded-lg text-xs font-semibold transition-colors"
                                title={
                                  order.items.some(
                                    (it) =>
                                      it.quantity -
                                        (returnedQtyByOrder.get(order.id)?.get(it.productId) || 0) >
                                      0
                                  )
                                    ? "Return Products"
                                    : "All items have already been returned"
                                }
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                <span className="hidden xl:inline">Return</span>
                              </button>
                            </>
                          )}

                          {/* Edit Order (Pending & within delivery date) */}
                          {isPending &&
                            (!order.deliveryDate ||
                              new Date().toISOString().split("T")[0] <=
                                order.deliveryDate) && (
                              <Link
                                href={`/orders/new?id=${order.id}`}
                                className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                                title="Edit Order (within delivery date)"
                              >
                                <Pencil className="w-4 h-4" />
                              </Link>
                            )}

                          {/* Cancel Order with Stock Reversal (Pending only) */}
                          {isPending && (
                            <button
                              onClick={() => onCancelOrder(order)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                              title="Cancel Order & Reverse Reserved Stock"
                            >
                              <Ban className="w-4 h-4" />
                            </button>
                          )}

                          {/* View Drawer Button */}
                          <button
                            onClick={() => onViewOrder(order)}
                            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                            title="Inspect Order Details & Fulfillment Timeline"
                          >
                            <Eye className="w-4 h-4" />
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
      )}

      {/* Bill Selection Modal (Original Invoice vs Return Bills) */}
      {billPickerOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs"
          onClick={() => setBillPickerOrder(null)}
        >
          <div
            className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Select Bill to Download</h3>
                <p className="text-xs text-slate-500">
                  {billPickerOrder.orderNumber} • {billPickerOrder.customer.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBillPickerOrder(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200/60"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 max-h-[70vh] overflow-y-auto">
              {/* Original Tax Invoice */}
              <div className="space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Original Tax Invoice
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onDownloadBill?.(billPickerOrder);
                    setBillPickerOrder(null);
                  }}
                  className="w-full flex items-center justify-between gap-3 p-3 rounded-xl border border-indigo-200 bg-indigo-50/50 hover:bg-indigo-100/70 text-left transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-mono font-bold text-indigo-900">
                      {billPickerOrder.invoiceNumber || billPickerOrder.orderNumber}
                    </p>
                    <p className="text-[11px] text-slate-600">
                      Total: {formatCurrency(billPickerOrder.totalAmount, true)}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-indigo-600 text-white rounded-lg text-[11px] font-semibold shrink-0">
                    <Download className="w-3 h-3" />
                    PDF
                  </span>
                </button>
              </div>

              {/* Returned Bills */}
              <div className="space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-purple-700">
                  Returned Bills ({(returnRecordsByOrder.get(billPickerOrder.id) || []).length})
                </p>
                <div className="space-y-2">
                  {(returnRecordsByOrder.get(billPickerOrder.id) || []).map((ret) => (
                    <button
                      key={ret.id}
                      type="button"
                      onClick={() => {
                        generateReturnBillPdf(ret);
                        setBillPickerOrder(null);
                      }}
                      className="w-full flex items-center justify-between gap-3 p-3 rounded-xl border border-purple-200 bg-purple-50/40 hover:bg-purple-100/60 text-left transition-colors"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono font-bold text-slate-900">
                            {ret.returnNumber}
                          </span>
                          <span className="text-[10px] text-slate-500">{ret.returnDate}</span>
                        </div>
                        <p className="text-[11px] text-slate-600 truncate">
                          {(ret.items || [])
                            .map((it) => `${it.productName} × ${it.quantity}`)
                            .join(", ")}
                        </p>
                        <p className="text-[11px] font-mono font-semibold text-purple-700">
                          {formatCurrency(ret.grandTotal, true)}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-slate-900 text-white rounded-lg text-[11px] font-semibold shrink-0">
                        <Download className="w-3 h-3" />
                        PDF
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
