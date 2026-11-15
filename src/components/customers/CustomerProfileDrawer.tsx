/**
 * @fileoverview Customer 360-Degree Profile Slide-Over Drawer
 * @module components/customers/CustomerProfileDrawer
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI Standards v1.2.0 (STANDARDS.md)
 * - Complete 360-degree customer intelligence: Contact & Statutory GSTIN credentials,
 *   Lifetime KPIs (Total Orders, AOV, Lifetime Spend, Unpaid Receivables), Credit Limit progress,
 *   Purchase History invoices, Payment settlement receipts, and Accounts Receivable ledger.
 * - Mobile-responsive slide-out sheet with smooth slide animation.
 *
 * @author Senior Development Team
 */

"use client";

import React, { useState } from "react";
import {
  X,
  User,
  Phone,
  Mail,
  ShieldCheck,
  CreditCard,
  MapPin,
  Calendar,
  FileText,
  Receipt,
  PlusCircle,
  Copy,
  Check,
  AlertTriangle,
  Award,
  Sparkles,
  ArrowUpRight,
  TrendingUp,
  Building,
  Edit,
} from "lucide-react";
import {
  Customer,
  CustomerPurchaseRecord,
  CustomerPaymentReceipt,
} from "@/types/customer-management";
import { calculateCustomerKPIs } from "@/data/mock-customers";
import { cn, formatCurrency, formatDate } from "@/lib/utils";

/**
 * Props for CustomerProfileDrawer
 */
export interface CustomerProfileDrawerProps {
  /** Target customer to view (or null if closed) */
  customer: Customer | null;
  /** Invoices linked to this customer */
  purchases: CustomerPurchaseRecord[];
  /** Payment receipts issued to this customer */
  payments: CustomerPaymentReceipt[];
  /** Whether the drawer is open */
  isOpen: boolean;
  /** Callback to close drawer */
  onClose: () => void;
  /** Callback to trigger editing */
  onEditCustomer?: (customer: Customer) => void;
  /** Callback to trigger payment collection modal */
  onRecordPayment?: (customer: Customer) => void;
}

/**
 * Customer 360 Profile Drawer Component
 */
export function CustomerProfileDrawer({
  customer,
  purchases = [],
  payments = [],
  isOpen,
  onClose,
  onEditCustomer,
  onRecordPayment,
}: CustomerProfileDrawerProps) {
  const [activeTab, setActiveTab] = useState<"purchases" | "payments" | "ledger">("purchases");
  const [copiedGSTIN, setCopiedGSTIN] = useState(false);

  if (!isOpen || !customer) return null;

  const kpis = calculateCustomerKPIs(customer, purchases);

  const handleCopyGSTIN = () => {
    if (!customer.gstin) return;
    navigator.clipboard.writeText(customer.gstin);
    setCopiedGSTIN(true);
    setTimeout(() => setCopiedGSTIN(false), 2000);
  };

  // Badge styles according to customer type
  const typeBadgeStyles: Record<string, string> = {
    Retail: "bg-slate-100 text-slate-700 border-slate-200",
    Wholesale: "bg-blue-50 text-blue-700 border-blue-200",
    Corporate: "bg-purple-50 text-purple-700 border-purple-200",
    VIP: "bg-amber-50 text-amber-700 border-amber-200",
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer Container */}
      <aside
        className={cn(
          "fixed top-0 right-0 bottom-0 z-50 w-full sm:w-[640px] lg:w-[720px] bg-white shadow-2xl border-l border-slate-200 flex flex-col transition-transform duration-300 ease-in-out animate-in slide-in-from-right",
          isOpen ? "translate-x-0" : "translate-x-full"
        )}
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/70">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-orange-500 text-white flex items-center justify-center font-bold text-base shadow-sm shrink-0">
              {customer.name
                .split(" ")
                .map((n) => n[0])
                .slice(0, 2)
                .join("")
                .toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-900 tracking-tight truncate max-w-[280px] sm:max-w-md">
                  {customer.name}
                </h2>
                <span
                  className={cn(
                    "px-2 py-0.5 rounded-md text-[10px] font-bold border",
                    typeBadgeStyles[customer.customerType] || "bg-slate-100 text-slate-700"
                  )}
                >
                  {customer.customerType}
                </span>
                <span
                  className={cn(
                    "px-2 py-0.5 rounded-full text-[10px] font-bold",
                    customer.status === "Active"
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-rose-100 text-rose-800"
                  )}
                >
                  {customer.status}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Customer ID: <span className="font-mono text-slate-600">{customer.id}</span> • Enrolled:{" "}
                {formatDate(customer.createdAt)}
              </p>
            </div>
          </div>

          {/* Quick Header Actions */}
          <div className="flex items-center gap-2">
            {onEditCustomer && (
              <button
                onClick={() => onEditCustomer(customer)}
                className="p-1.5 text-slate-500 hover:text-slate-800 rounded-lg hover:bg-slate-200/70 transition-colors"
                title="Edit Customer"
                aria-label="Edit Customer"
              >
                <Edit className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200/70 transition-colors"
              aria-label="Close profile drawer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Action Callout if Outstanding Dues Exist */}
          {customer.outstandingBalance > 0 && (
            <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-bold text-amber-900">
                    Accounts Receivable Dues: {formatCurrency(customer.outstandingBalance, true)}
                  </div>
                  <div className="text-[11px] text-amber-700">
                    Credit line utilized: {Math.round(kpis.creditUtilizationPercentage)}% of{" "}
                    {formatCurrency(customer.creditLimit || 0)} limit.
                  </div>
                </div>
              </div>

              {onRecordPayment && (
                <button
                  onClick={() => onRecordPayment(customer)}
                  className="px-3.5 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold shadow-xs transition-colors shrink-0 flex items-center justify-center gap-1.5"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>+ Record Payment</span>
                </button>
              )}
            </div>
          )}

          {/* 4-KPI Metric Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {/* Total Orders */}
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                Total Orders
              </span>
              <div className="mt-1 text-lg font-extrabold text-slate-900">
                {kpis.totalOrders}
              </div>
              <span className="text-[10px] text-slate-400 mt-0.5 block">Lifetime Invoices</span>
            </div>

            {/* Average Order Value */}
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                Average Order
              </span>
              <div className="mt-1 text-lg font-extrabold text-slate-900">
                {formatCurrency(kpis.averageOrderValue)}
              </div>
              <span className="text-[10px] text-slate-400 mt-0.5 block">Per Transaction</span>
            </div>

            {/* Lifetime Spend */}
            <div className="p-3.5 rounded-xl bg-emerald-50/50 border border-emerald-200/70">
              <span className="text-[11px] font-semibold text-emerald-800 uppercase tracking-wider block">
                Lifetime Spend
              </span>
              <div className="mt-1 text-lg font-extrabold text-emerald-900">
                {formatCurrency(kpis.lifetimeSpend)}
              </div>
              <span className="text-[10px] text-emerald-700 mt-0.5 block">Gross Sales Value</span>
            </div>

            {/* Unpaid Balance */}
            <div
              className={cn(
                "p-3.5 rounded-xl border",
                customer.outstandingBalance > 0
                  ? "bg-rose-50/50 border-rose-200/80"
                  : "bg-slate-50 border-slate-200/80"
              )}
            >
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                Unpaid Balance
              </span>
              <div
                className={cn(
                  "mt-1 text-lg font-extrabold",
                  customer.outstandingBalance > 0 ? "text-rose-600" : "text-slate-900"
                )}
              >
                {formatCurrency(customer.outstandingBalance, true)}
              </div>
              <span className="text-[10px] text-slate-400 mt-0.5 block">Current Due</span>
            </div>
          </div>

          {/* Contact, GST & Credit Limits Overview Card */}
          <div className="p-4 rounded-2xl border border-slate-200 bg-white shadow-2xs space-y-4">
            <div className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center justify-between border-b border-slate-100 pb-2">
              <span>Account Credentials & Credit Line</span>
              <div className="flex items-center gap-1.5 text-orange-600 font-semibold lowercase">
                <Award className="w-3.5 h-3.5" />
                <span>{customer.loyaltyPoints} Reward Points</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              {/* Phone */}
              <div className="flex items-start gap-2.5">
                <Phone className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                <div>
                  <span className="text-slate-400 text-[11px] block">Mobile Phone</span>
                  <span className="font-semibold text-slate-900">{customer.mobile}</span>
                </div>
              </div>

              {/* Email */}
              <div className="flex items-start gap-2.5">
                <Mail className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                <div>
                  <span className="text-slate-400 text-[11px] block">Email Address</span>
                  <span className="font-semibold text-slate-900">
                    {customer.email || "No email registered"}
                  </span>
                </div>
              </div>

              {/* GSTIN */}
              <div className="flex items-start gap-2.5 sm:col-span-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div className="flex-1 flex items-center justify-between">
                  <div>
                    <span className="text-slate-400 text-[11px] block">
                      Statutory GSTIN (Tax Identification)
                    </span>
                    {customer.gstin ? (
                      <span className="font-mono font-bold text-slate-800 text-xs">
                        {customer.gstin}
                      </span>
                    ) : (
                      <span className="text-slate-400 italic">Not provided (Retail Consumer)</span>
                    )}
                  </div>
                  {customer.gstin && (
                    <button
                      type="button"
                      onClick={handleCopyGSTIN}
                      className="px-2 py-1 rounded-md text-[11px] font-medium text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 transition-colors flex items-center gap-1"
                    >
                      {copiedGSTIN ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-600" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>

              {/* Addresses */}
              <div className="flex items-start gap-2.5 sm:col-span-2 pt-2 border-t border-slate-100">
                <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <span className="text-slate-400 text-[11px] block">Billing Address</span>
                  <p className="text-slate-700 leading-relaxed font-medium">
                    {customer.billingAddress.street}, {customer.billingAddress.city},{" "}
                    {customer.billingAddress.state} - {customer.billingAddress.postalCode},{" "}
                    {customer.billingAddress.country}
                  </p>
                </div>
              </div>

              {/* Credit Limit & Utilization */}
              {customer.creditLimit > 0 && (
                <div className="sm:col-span-2 pt-2 border-t border-slate-100">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-semibold text-slate-700">
                      Credit Line: {formatCurrency(customer.creditLimit)}
                    </span>
                    <span className="text-slate-500 font-mono">
                      Available: {formatCurrency(kpis.availableCredit, true)}
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      style={{ width: `${kpis.creditUtilizationPercentage}%` }}
                      className={cn(
                        "h-full rounded-full transition-all duration-500",
                        kpis.creditUtilizationPercentage > 90
                          ? "bg-rose-500"
                          : kpis.creditUtilizationPercentage > 60
                          ? "bg-amber-500"
                          : "bg-emerald-500"
                      )}
                    />
                  </div>
                </div>
              )}
            </div>

            {customer.notes && (
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/60 text-xs text-slate-600 italic">
                Notes: {customer.notes}
              </div>
            )}
          </div>

          {/* TABBED INTERFACE: Purchase History, Payment History, Outstanding Ledger */}
          <div className="space-y-4">
            {/* Tab Buttons */}
            <div className="flex items-center border-b border-slate-200">
              <button
                type="button"
                onClick={() => setActiveTab("purchases")}
                className={cn(
                  "py-2.5 px-3.5 text-xs font-bold border-b-2 transition-colors flex items-center gap-1.5",
                  activeTab === "purchases"
                    ? "border-orange-500 text-orange-600"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                )}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Purchase History ({purchases.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("payments")}
                className={cn(
                  "py-2.5 px-3.5 text-xs font-bold border-b-2 transition-colors flex items-center gap-1.5",
                  activeTab === "payments"
                    ? "border-orange-500 text-orange-600"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                )}
              >
                <Receipt className="w-3.5 h-3.5" />
                <span>Payment Receipts ({payments.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("ledger")}
                className={cn(
                  "py-2.5 px-3.5 text-xs font-bold border-b-2 transition-colors flex items-center gap-1.5",
                  activeTab === "ledger"
                    ? "border-orange-500 text-orange-600"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                )}
              >
                <CreditCard className="w-3.5 h-3.5" />
                <span>Outstanding Ledger</span>
              </button>
            </div>

            {/* TAB CONTENT 1: Purchase History */}
            {activeTab === "purchases" && (
              <div className="space-y-3">
                {purchases.length === 0 ? (
                  <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                    <FileText className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <p className="text-xs font-semibold text-slate-600">
                      No invoices recorded for this customer yet.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {purchases.map((inv) => (
                      <div
                        key={inv.id}
                        className="p-3.5 rounded-xl border border-slate-200/80 bg-white hover:border-slate-300 transition-colors shadow-2xs space-y-2"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-slate-900">
                              {inv.invoiceNumber}
                            </span>
                            <span
                              className={cn(
                                "px-2 py-0.5 rounded-full text-[10px] font-bold",
                                inv.status === "Paid"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : inv.status === "Partially Paid"
                                  ? "bg-amber-100 text-amber-800"
                                  : inv.status === "Overdue"
                                  ? "bg-rose-100 text-rose-800"
                                  : "bg-orange-100 text-orange-800"
                              )}
                            >
                              {inv.status}
                            </span>
                          </div>
                          <span className="text-[11px] text-slate-400">
                            {formatDate(inv.date)}
                          </span>
                        </div>

                        {inv.itemsSummary && (
                          <p className="text-xs text-slate-600 truncate">
                            {inv.itemsSummary}
                          </p>
                        )}

                        <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-100">
                          <span className="text-slate-500">
                            Items: <span className="font-medium text-slate-800">{inv.itemsCount}</span>
                          </span>
                          <div className="flex items-center gap-3">
                            <span className="text-slate-500">
                              Total: <span className="font-bold text-slate-900">{formatCurrency(inv.totalAmount)}</span>
                            </span>
                            {inv.amountDue > 0 && (
                              <span className="text-rose-600 font-bold">
                                Due: {formatCurrency(inv.amountDue)}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB CONTENT 2: Payment History */}
            {activeTab === "payments" && (
              <div className="space-y-3">
                {payments.length === 0 ? (
                  <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                    <Receipt className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <p className="text-xs font-semibold text-slate-600">
                      No payment settlements recorded yet.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {payments.map((rcpt) => (
                      <div
                        key={rcpt.id}
                        className="p-3.5 rounded-xl border border-slate-200/80 bg-white hover:border-slate-300 transition-colors shadow-2xs space-y-1.5"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-slate-900">
                              {rcpt.receiptNumber}
                            </span>
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-700">
                              {rcpt.paymentMode}
                            </span>
                          </div>
                          <span className="font-bold text-emerald-600 text-xs">
                            +{formatCurrency(rcpt.amount, true)}
                          </span>
                        </div>

                        <div className="flex items-center justify-between text-[11px] text-slate-500">
                          <span>{formatDate(rcpt.date, true)}</span>
                          {rcpt.transactionReference && (
                            <span className="font-mono text-slate-600">
                              Ref: {rcpt.transactionReference}
                            </span>
                          )}
                        </div>

                        {rcpt.notes && (
                          <p className="text-[11px] text-slate-500 italic pt-1 border-t border-slate-100">
                            {rcpt.notes}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB CONTENT 3: Outstanding Ledger & "+ Record Payment" */}
            {activeTab === "ledger" && (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-slate-800">
                        Accounts Receivable Statement
                      </span>
                      <p className="text-[11px] text-slate-500">
                        Running debit & credit transaction ledger
                      </p>
                    </div>

                    {onRecordPayment && customer.outstandingBalance > 0 && (
                      <button
                        onClick={() => onRecordPayment(customer)}
                        className="px-3 py-1.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold transition-colors shadow-xs"
                      >
                        + Record Payment
                      </button>
                    )}
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between py-1 border-b border-slate-200">
                      <span className="text-slate-500">Total Billed Invoices (Debits):</span>
                      <span className="font-bold text-slate-900">
                        {formatCurrency(kpis.lifetimeSpend, true)}
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-200">
                      <span className="text-slate-500">Total Credits & Payments Cleared:</span>
                      <span className="font-bold text-emerald-600">
                        {formatCurrency(kpis.lifetimeSpend - customer.outstandingBalance, true)}
                      </span>
                    </div>
                    <div className="flex justify-between py-1.5 font-bold text-sm">
                      <span className="text-slate-900">Net Outstanding Payable:</span>
                      <span
                        className={
                          customer.outstandingBalance > 0 ? "text-rose-600" : "text-emerald-600"
                        }
                      >
                        {formatCurrency(customer.outstandingBalance, true)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl border border-slate-200 bg-white text-xs space-y-2">
                  <div className="font-bold text-slate-800">Credit Risk Assessment:</div>
                  <p className="text-slate-600 leading-relaxed">
                    {customer.outstandingBalance === 0
                      ? "Account is in full good standing with zero overdue dues. Eligible for promotional loyalty multipliers."
                      : customer.outstandingBalance > customer.creditLimit && customer.creditLimit > 0
                      ? "Account has breached the approved credit threshold. Invoicing on credit is restricted until arrears are settled."
                      : "Account has pending invoices within agreed commercial credit terms."}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Drawer Footer */}
        <div className="p-4 border-t border-slate-100 bg-slate-50/80 flex items-center justify-between">
          <span className="text-xs text-slate-500">
            Retaillet 360° Customer Intelligence
          </span>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 font-semibold text-xs hover:bg-slate-50 transition-colors"
          >
            Close
          </button>
        </div>
      </aside>
    </>
  );
}
