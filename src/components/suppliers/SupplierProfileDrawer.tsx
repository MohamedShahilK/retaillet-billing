/**
 * @fileoverview Vendor 360-Degree Profile & Ledger Drawer
 * @module components/suppliers/SupplierProfileDrawer
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI Standards v1.2.0 (STANDARDS.md)
 * - Complete 360-degree vendor auditing view: contact details, statutory GSTIN,
 *   banking coordinates, procurement analytics, and granular tabbed ledgers
 *   (Pending Payables, Purchase History, Disbursement Records).
 * - Full responsiveness with keyboard navigation and accessibility focus handling.
 *
 * @author Senior Development Team
 */

"use client";

import React, { useState, useEffect } from "react";
import {
  X,
  Building2,
  User,
  Phone,
  Mail,
  MapPin,
  CreditCard,
  FileText,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Copy,
  ExternalLink,
  DollarSign,
  Plus,
  Receipt,
  Calendar,
  History,
  TrendingUp,
  ShieldCheck,
  Check,
  Edit2,
} from "lucide-react";
import {
  Supplier,
  PurchaseBill,
  SupplierPaymentRecord,
} from "@/types/supplier-management";
import { formatCurrency, cn } from "@/lib/utils";
import { validateGSTIN } from "@/data/mock-suppliers";

/**
 * Props definition for SupplierProfileDrawer
 */
export interface SupplierProfileDrawerProps {
  /** Target supplier being inspected */
  supplier: Supplier | null;
  /** Whether drawer is open */
  isOpen: boolean;
  /** Close callback */
  onClose: () => void;
  /** All purchase bills */
  bills: PurchaseBill[];
  /** All payment disbursements */
  paymentRecords: SupplierPaymentRecord[];
  /** Callback to trigger payment modal for this supplier */
  onRecordPayment: (supplierId: string, billId?: string) => void;
  /** Callback to trigger edit modal for this supplier */
  onEditSupplier: (supplier: Supplier) => void;
}

type DrawerTab = "payables" | "purchases" | "payments" | "details";

/**
 * Supplier 360-Degree Profile Drawer Component
 */
export function SupplierProfileDrawer({
  supplier,
  isOpen,
  onClose,
  bills,
  paymentRecords,
  onRecordPayment,
  onEditSupplier,
}: SupplierProfileDrawerProps) {
  const [activeTab, setActiveTab] = useState<DrawerTab>("payables");
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  // Reset tab when supplier changes
  useEffect(() => {
    if (supplier) {
      // Default to payables if supplier has pending balance, else purchases
      setActiveTab(supplier.pendingBalance > 0 ? "payables" : "purchases");
    }
  }, [supplier?.id, supplier?.pendingBalance]);

  if (!isOpen || !supplier) return null;

  // Filter bills and payments for this vendor
  const vendorBills = bills.filter((b) => b.supplierId === supplier.id);
  const pendingBills = vendorBills.filter((b) => b.balanceAmount > 0);
  const vendorPayments = paymentRecords.filter((p) => p.supplierId === supplier.id);

  // Aggregated totals
  const totalBillsAmount = vendorBills.reduce((sum, b) => sum + b.totalAmount, 0);
  const totalPaidAmount = vendorBills.reduce((sum, b) => sum + b.paidAmount, 0);

  const copyToClipboard = (text: string, fieldKey: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldKey);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const gstinInfo = validateGSTIN(supplier.gstin);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-200">
      {/* Backdrop overlay */}
      <div className="flex-1" onClick={onClose} aria-label="Close backdrop" />

      {/* Drawer Container */}
      <div className="relative w-full max-w-3xl h-full bg-white shadow-2xl flex flex-col border-l border-slate-200 overflow-hidden animate-in slide-in-from-right duration-200">
        {/* Drawer Header */}
        <div className="p-6 border-b border-slate-200 bg-slate-50/70 flex items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-orange-500 text-white flex items-center justify-center font-bold text-xl shadow-md shadow-orange-500/20 shrink-0">
              {supplier.companyName.charAt(0)}
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                  {supplier.companyName}
                </h2>
                <span
                  className={cn(
                    "px-2.5 py-0.5 rounded-full text-xs font-semibold border",
                    supplier.status === "Active"
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : "bg-slate-100 text-slate-600 border-slate-200"
                  )}
                >
                  {supplier.status}
                </span>
                <span className="text-xs px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 font-medium">
                  {supplier.category || "Wholesale Partner"}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1 flex items-center gap-2">
                <span>Contact: {supplier.contactPerson}</span>
                <span>&bull;</span>
                <span>Payment Terms: {supplier.paymentTerms}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onEditSupplier(supplier)}
              className="p-2 text-slate-500 hover:text-slate-700 hover:bg-slate-200/60 rounded-lg transition-colors"
              title="Edit Supplier Details"
            >
              <Edit2 className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 rounded-lg transition-colors"
              aria-label="Close drawer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Procurement Summary Strip */}
        <div className="grid grid-cols-3 divide-x divide-slate-100 border-b border-slate-100 bg-white">
          <div className="p-4 text-center">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block mb-0.5">
              Lifetime Purchases
            </span>
            <span className="text-lg font-bold text-slate-900">
              {formatCurrency(supplier.totalPurchases)}
            </span>
            <span className="text-[10px] text-slate-400 block mt-0.5">
              {vendorBills.length} Invoices recorded
            </span>
          </div>

          <div className="p-4 text-center">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block mb-0.5">
              Total Disbursed
            </span>
            <span className="text-lg font-bold text-emerald-600">
              {formatCurrency(totalPaidAmount)}
            </span>
            <span className="text-[10px] text-emerald-600/80 block mt-0.5">
              {vendorPayments.length} Payments cleared
            </span>
          </div>

          <div className="p-4 text-center bg-orange-50/30">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-orange-700 block mb-0.5">
              Pending AP Balance
            </span>
            <span
              className={cn(
                "text-lg font-bold",
                supplier.pendingBalance > 0 ? "text-orange-600" : "text-emerald-600"
              )}
            >
              {formatCurrency(supplier.pendingBalance)}
            </span>
            <span className="text-[10px] text-orange-600/80 block mt-0.5 font-medium">
              {pendingBills.length} Pending Bills
            </span>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-2 px-6 pt-3 border-b border-slate-200 bg-slate-50/50">
          <button
            onClick={() => setActiveTab("payables")}
            className={cn(
              "px-4 py-2.5 text-xs font-bold border-b-2 transition-all flex items-center gap-2",
              activeTab === "payables"
                ? "border-orange-500 text-orange-600 bg-white rounded-t-lg shadow-2xs"
                : "border-transparent text-slate-500 hover:text-slate-800"
            )}
          >
            <Clock className="w-3.5 h-3.5" />
            Pending Payables ({pendingBills.length})
          </button>

          <button
            onClick={() => setActiveTab("purchases")}
            className={cn(
              "px-4 py-2.5 text-xs font-bold border-b-2 transition-all flex items-center gap-2",
              activeTab === "purchases"
                ? "border-orange-500 text-orange-600 bg-white rounded-t-lg shadow-2xs"
                : "border-transparent text-slate-500 hover:text-slate-800"
            )}
          >
            <Receipt className="w-3.5 h-3.5" />
            Purchase Bills ({vendorBills.length})
          </button>

          <button
            onClick={() => setActiveTab("payments")}
            className={cn(
              "px-4 py-2.5 text-xs font-bold border-b-2 transition-all flex items-center gap-2",
              activeTab === "payments"
                ? "border-orange-500 text-orange-600 bg-white rounded-t-lg shadow-2xs"
                : "border-transparent text-slate-500 hover:text-slate-800"
            )}
          >
            <History className="w-3.5 h-3.5" />
            Payment History ({vendorPayments.length})
          </button>

          <button
            onClick={() => setActiveTab("details")}
            className={cn(
              "px-4 py-2.5 text-xs font-bold border-b-2 transition-all flex items-center gap-2",
              activeTab === "details"
                ? "border-orange-500 text-orange-600 bg-white rounded-t-lg shadow-2xs"
                : "border-transparent text-slate-500 hover:text-slate-800"
            )}
          >
            <Building2 className="w-3.5 h-3.5" />
            Vendor Profile & Banking
          </button>
        </div>

        {/* Tab Content Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {/* TAB 1: PENDING PAYABLES */}
          {activeTab === "payables" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Outstanding Invoices & Payables
                  </h3>
                  <p className="text-xs text-slate-500">
                    Pending bills due under {supplier.paymentTerms} credit terms
                  </p>
                </div>
                {supplier.pendingBalance > 0 && (
                  <button
                    onClick={() => onRecordPayment(supplier.id)}
                    className="px-3.5 py-1.5 text-xs font-semibold text-white bg-orange-500 hover:bg-orange-600 rounded-lg shadow-xs flex items-center gap-1.5 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Record Payment
                  </button>
                )}
              </div>

              {pendingBills.length === 0 ? (
                <div className="p-8 text-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50">
                  <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
                  <p className="text-sm font-semibold text-slate-800">
                    All Invoices Fully Settled
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    No pending accounts payable balance currently owed to {supplier.companyName}.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {pendingBills.map((bill) => {
                    const isOverdue = bill.status === "Overdue";
                    return (
                      <div
                        key={bill.id}
                        className={cn(
                          "p-4 rounded-xl border transition-all shadow-2xs",
                          isOverdue
                            ? "border-rose-200 bg-rose-50/30"
                            : "border-slate-200 bg-white hover:border-slate-300"
                        )}
                      >
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-xs font-bold text-slate-900">
                                {bill.billNumber}
                              </span>
                              <span
                                className={cn(
                                  "px-2 py-0.5 rounded text-[11px] font-semibold",
                                  isOverdue
                                    ? "bg-rose-100 text-rose-700"
                                    : "bg-amber-100 text-amber-700"
                                )}
                              >
                                {bill.status}
                              </span>
                            </div>
                            <p className="text-xs text-slate-500 mt-1">
                              Issued: {bill.billDate} &bull; Due:{" "}
                              <span
                                className={cn(
                                  "font-semibold",
                                  isOverdue ? "text-rose-600" : "text-slate-700"
                                )}
                              >
                                {bill.dueDate}
                              </span>
                            </p>
                            {bill.summary && (
                              <p className="text-xs text-slate-600 mt-1.5 bg-slate-100/60 p-1.5 rounded">
                                {bill.summary}
                              </p>
                            )}
                          </div>

                          <div className="text-right">
                            <span className="text-xs text-slate-400 block">Pending Balance</span>
                            <span
                              className={cn(
                                "text-base font-bold",
                                isOverdue ? "text-rose-600" : "text-slate-900"
                              )}
                            >
                              {formatCurrency(bill.balanceAmount)}
                            </span>
                            <span className="text-[11px] text-slate-400 block">
                              Total: {formatCurrency(bill.totalAmount)}
                            </span>
                          </div>
                        </div>

                        <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between">
                          <span className="text-[11px] text-slate-500">
                            {bill.itemsCount} SKUs included &bull; Paid:{" "}
                            {formatCurrency(bill.paidAmount)}
                          </span>
                          <button
                            onClick={() => onRecordPayment(supplier.id, bill.id)}
                            className="px-3 py-1 text-xs font-semibold text-orange-600 hover:text-orange-700 hover:bg-orange-50 rounded-md transition-colors"
                          >
                            Pay This Bill &rarr;
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: PURCHASE BILLS HISTORY */}
          {activeTab === "purchases" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Purchase Order & Bill History
                  </h3>
                  <p className="text-xs text-slate-500">
                    Chronological audit trail of vendor procurement
                  </p>
                </div>
              </div>

              {vendorBills.length === 0 ? (
                <div className="p-8 text-center rounded-xl border border-dashed border-slate-200">
                  <Receipt className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm font-semibold text-slate-700">No Purchase Bills Recorded</p>
                  <p className="text-xs text-slate-400 mt-1">
                    No purchase invoices have been logged for this supplier yet.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {vendorBills.map((bill) => (
                    <div
                      key={bill.id}
                      className="p-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50/50 transition-colors flex items-center justify-between"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-slate-900">
                            {bill.billNumber}
                          </span>
                          <span
                            className={cn(
                              "px-2 py-0.5 rounded text-[10px] font-semibold",
                              bill.status === "Paid"
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : bill.status === "Overdue"
                                ? "bg-rose-50 text-rose-700 border border-rose-200"
                                : "bg-amber-50 text-amber-700 border border-amber-200"
                            )}
                          >
                            {bill.status}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-1">
                          Date: {bill.billDate} &bull; Due: {bill.dueDate} &bull; {bill.itemsCount} SKUs
                        </p>
                      </div>

                      <div className="text-right">
                        <span className="text-sm font-bold text-slate-900 block">
                          {formatCurrency(bill.totalAmount)}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          {bill.balanceAmount > 0
                            ? `Balance: ${formatCurrency(bill.balanceAmount)}`
                            : "Fully Settled"}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: PAYMENT HISTORY */}
          {activeTab === "payments" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Disbursement Ledger & Payment Vouchers
                  </h3>
                  <p className="text-xs text-slate-500">
                    Record of settled cheques, NEFT/RTGS wire transfers, and UPI remittances
                  </p>
                </div>
              </div>

              {vendorPayments.length === 0 ? (
                <div className="p-8 text-center rounded-xl border border-dashed border-slate-200">
                  <History className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm font-semibold text-slate-700">No Disbursements Recorded</p>
                  <p className="text-xs text-slate-400 mt-1">
                    No payment transactions have been logged for this vendor.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {vendorPayments.map((pay) => (
                    <div
                      key={pay.id}
                      className="p-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50/50 transition-colors"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-slate-900">
                            {pay.paymentNumber}
                          </span>
                          <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                            {pay.paymentMethod}
                          </span>
                          <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700">
                            {pay.status}
                          </span>
                        </div>
                        <span className="text-sm font-bold text-emerald-600">
                          {formatCurrency(pay.amount)}
                        </span>
                      </div>

                      <div className="mt-2 text-xs text-slate-500 flex flex-wrap items-center gap-x-4 gap-y-1">
                        <span>Date: {pay.paymentDate}</span>
                        <span>Ref: <span className="font-mono text-slate-700">{pay.referenceNumber}</span></span>
                        {pay.allocatedBillNumber && (
                          <span>Allocated: <span className="font-mono text-slate-700">{pay.allocatedBillNumber}</span></span>
                        )}
                        <span>Recorded by: {pay.recordedBy}</span>
                      </div>

                      {pay.notes && (
                        <p className="mt-1.5 text-xs text-slate-600 italic bg-slate-50 p-1.5 rounded">
                          {pay.notes}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: VENDOR PROFILE & BANKING */}
          {activeTab === "details" && (
            <div className="space-y-6">
              {/* Statutory GSTIN Card */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-orange-500" />
                  Statutory GSTIN Compliance
                </h4>
                <div className="flex items-center justify-between bg-white p-3 rounded-lg border border-slate-200">
                  <div>
                    <span className="text-xs text-slate-400 block">Registered GSTIN</span>
                    <span className="font-mono text-base font-bold text-slate-900 tracking-wider">
                      {supplier.gstin}
                    </span>
                    {gstinInfo.isValid && (
                      <span className="text-xs text-emerald-600 block mt-0.5">
                        Verified in {gstinInfo.stateName}
                      </span>
                    )}
                  </div>
                  <button
                    onClick={() => copyToClipboard(supplier.gstin, "gstin")}
                    className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors flex items-center gap-1.5 text-xs font-semibold"
                  >
                    {copiedField === "gstin" ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-600" />
                        <span className="text-emerald-600">Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Banking & Wire Disbursement Details */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-orange-500" />
                    Banking Coordinates for Settlement
                  </h4>
                  <button
                    onClick={() =>
                      copyToClipboard(
                        `Bank: ${supplier.bankDetails.bankName}\nA/C: ${supplier.bankDetails.accountNumber}\nIFSC: ${supplier.bankDetails.ifscOrSwiftCode}\nName: ${supplier.bankDetails.accountHolderName}`,
                        "bank"
                      )
                    }
                    className="text-xs text-orange-600 hover:text-orange-700 font-semibold flex items-center gap-1"
                  >
                    {copiedField === "bank" ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span className="text-emerald-600">Bank Info Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy All Bank Info</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="bg-white p-3 rounded-lg border border-slate-200">
                    <span className="text-slate-400 block mb-0.5">Bank Institution</span>
                    <span className="font-semibold text-slate-900">
                      {supplier.bankDetails.bankName}
                    </span>
                    {supplier.bankDetails.branchName && (
                      <span className="text-slate-500 block text-[11px]">
                        {supplier.bankDetails.branchName}
                      </span>
                    )}
                  </div>

                  <div className="bg-white p-3 rounded-lg border border-slate-200">
                    <span className="text-slate-400 block mb-0.5">Account Number</span>
                    <span className="font-mono font-bold text-slate-900">
                      {supplier.bankDetails.accountNumber}
                    </span>
                    <span className="text-slate-500 block text-[11px]">
                      {supplier.bankDetails.accountType} Account
                    </span>
                  </div>

                  <div className="bg-white p-3 rounded-lg border border-slate-200">
                    <span className="text-slate-400 block mb-0.5">IFSC / SWIFT Code</span>
                    <span className="font-mono font-bold text-slate-900">
                      {supplier.bankDetails.ifscOrSwiftCode}
                    </span>
                  </div>

                  <div className="bg-white p-3 rounded-lg border border-slate-200">
                    <span className="text-slate-400 block mb-0.5">Beneficiary Account Name</span>
                    <span className="font-semibold text-slate-900">
                      {supplier.bankDetails.accountHolderName}
                    </span>
                  </div>
                </div>
              </div>

              {/* Contact Information */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
                  <User className="w-4 h-4 text-orange-500" />
                  Key Representative & Communications
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="bg-white p-3 rounded-lg border border-slate-200 flex items-center gap-3">
                    <Phone className="w-4 h-4 text-slate-400" />
                    <div>
                      <span className="text-slate-400 block">Phone</span>
                      <a
                        href={`tel:${supplier.phone}`}
                        className="font-medium text-slate-900 hover:text-orange-600"
                      >
                        {supplier.phone}
                      </a>
                    </div>
                  </div>

                  <div className="bg-white p-3 rounded-lg border border-slate-200 flex items-center gap-3">
                    <Mail className="w-4 h-4 text-slate-400" />
                    <div>
                      <span className="text-slate-400 block">Email</span>
                      <a
                        href={`mailto:${supplier.email}`}
                        className="font-medium text-slate-900 hover:text-orange-600 break-all"
                      >
                        {supplier.email}
                      </a>
                    </div>
                  </div>

                  <div className="bg-white p-3 rounded-lg border border-slate-200 md:col-span-2 flex items-start gap-3">
                    <MapPin className="w-4 h-4 text-slate-400 mt-0.5" />
                    <div>
                      <span className="text-slate-400 block">Registered Business Address</span>
                      <span className="font-medium text-slate-900">
                        {supplier.address.street}, {supplier.address.city},{" "}
                        {supplier.address.state} — {supplier.address.postalCode},{" "}
                        {supplier.address.country}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Notes */}
              {supplier.notes && (
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                    Commercial Terms & Internal Notes
                  </h4>
                  <p className="text-xs text-slate-700 bg-white p-3 rounded-lg border border-slate-200">
                    {supplier.notes}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Drawer Action Bar */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="text-xs text-slate-500">
            Registered: {new Date(supplier.createdAt).toLocaleDateString()}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => onEditSupplier(supplier)}
              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors"
            >
              Edit Details
            </button>
            <button
              onClick={() => onRecordPayment(supplier.id)}
              className="px-4 py-2 text-xs font-semibold text-white bg-orange-500 hover:bg-orange-600 rounded-lg shadow-xs shadow-orange-500/20 transition-colors flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              Record Payment
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
