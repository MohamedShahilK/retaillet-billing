/**
 * @fileoverview Supplier Payment Disbursement Recording Modal
 * @module components/suppliers/RecordSupplierPaymentModal
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI Standards v1.2.0 (STANDARDS.md)
 * - Captures accounts payable settlement vouchers across Cheque, NEFT/RTGS, UPI, and Cash.
 * - Deducts pending supplier balance and updates associated purchase bills.
 * - Dynamic reference number validation based on payment method.
 *
 * @author Senior Development Team
 */

"use client";

import React, { useState, useEffect } from "react";
import {
  X,
  CreditCard,
  Building2,
  Calendar,
  DollarSign,
  FileText,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  ArrowRight,
} from "lucide-react";
import {
  Supplier,
  PurchaseBill,
  SupplierPaymentRecord,
  PaymentDisbursementMethod,
} from "@/types/supplier-management";
import { formatCurrency, cn } from "@/lib/utils";

/**
 * Props definition for RecordSupplierPaymentModal
 */
export interface RecordSupplierPaymentModalProps {
  /** Modal open status */
  isOpen: boolean;
  /** Modal close callback */
  onClose: () => void;
  /** List of suppliers to choose from */
  suppliers: Supplier[];
  /** Pre-selected supplier id if opened from a specific vendor row/drawer */
  selectedSupplierId?: string;
  /** List of all purchase bills */
  bills?: PurchaseBill[];
  /** Pre-selected purchase bill id if recording payment against a specific bill */
  selectedBillId?: string;
  /** Callback triggered when disbursement is submitted */
  onRecordPayment: (
    payment: Omit<SupplierPaymentRecord, "id" | "createdAt">
  ) => void;
}

const PAYMENT_METHODS: PaymentDisbursementMethod[] = [
  "NEFT/RTGS",
  "Cheque",
  "UPI",
  "Cash",
];

const SOURCE_ACCOUNTS = [
  "HDFC Primary Corporate Current A/C (*4819)",
  "ICICI Central Operating A/C (*3021)",
  "State Bank of India Treasury A/C (*1104)",
  "Petty Cash Vault (Store #01)",
];

/**
 * RecordSupplierPaymentModal Component
 */
export function RecordSupplierPaymentModal({
  isOpen,
  onClose,
  suppliers,
  selectedSupplierId,
  bills = [],
  selectedBillId,
  onRecordPayment,
}: RecordSupplierPaymentModalProps) {
  // Current active supplier
  const [supplierId, setSupplierId] = useState<string>("");
  const [amount, setAmount] = useState<string>("");
  const [paymentDate, setPaymentDate] = useState<string>("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentDisbursementMethod>("NEFT/RTGS");
  const [referenceNumber, setReferenceNumber] = useState<string>("");
  const [allocatedBillId, setAllocatedBillId] = useState<string>("");
  const [sourceAccount, setSourceAccount] = useState<string>(SOURCE_ACCOUNTS[0]);
  const [notes, setNotes] = useState<string>("");
  const [recordedBy, setRecordedBy] = useState<string>("Finance Lead (P. Kulkarni)");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Initialize today's date
  useEffect(() => {
    const today = new Date().toISOString().split("T")[0];
    setPaymentDate(today);
  }, []);

  // Sync selected supplier and bill when modal opens
  useEffect(() => {
    if (isOpen) {
      const initialSupId =
        selectedSupplierId || (suppliers.length > 0 ? suppliers[0].id : "");
      setSupplierId(initialSupId);

      const initialBillId = selectedBillId || "";
      setAllocatedBillId(initialBillId);

      // If a bill is selected, prefill its balance
      if (initialBillId) {
        const foundBill = bills.find((b) => b.id === initialBillId);
        if (foundBill) {
          setAmount(foundBill.balanceAmount.toString());
        }
      } else if (initialSupId) {
        const foundSup = suppliers.find((s) => s.id === initialSupId);
        if (foundSup && foundSup.pendingBalance > 0) {
          setAmount(foundSup.pendingBalance.toString());
        } else {
          setAmount("");
        }
      }

      // Generate suggested default reference based on method
      setReferenceNumber(`UTR-${Math.floor(1000000000 + Math.random() * 9000000000)}`);
      setErrors({});
    }
  }, [isOpen, selectedSupplierId, selectedBillId, suppliers, bills]);

  // Update default reference placeholder when payment method switches
  const handleMethodChange = (newMethod: PaymentDisbursementMethod) => {
    setPaymentMethod(newMethod);
    if (newMethod === "NEFT/RTGS") {
      setReferenceNumber(`UTR-${Math.floor(1000000000 + Math.random() * 9000000000)}`);
    } else if (newMethod === "Cheque") {
      setReferenceNumber(`CHQ-${Math.floor(100000 + Math.random() * 900000)}`);
    } else if (newMethod === "UPI") {
      setReferenceNumber(`UPI-${Math.floor(100000000000 + Math.random() * 900000000000)}`);
    } else {
      setReferenceNumber(`CSH-VCH-${Math.floor(1000 + Math.random() * 9000)}`);
    }
  };

  const currentSupplier = suppliers.find((s) => s.id === supplierId);
  const pendingBillsForSupplier = bills.filter(
    (b) => b.supplierId === supplierId && b.balanceAmount > 0
  );

  const handleBillSelect = (billId: string) => {
    setAllocatedBillId(billId);
    if (billId) {
      const selected = bills.find((b) => b.id === billId);
      if (selected) {
        setAmount(selected.balanceAmount.toString());
      }
    }
  };

  const handlePayFullBalance = () => {
    if (currentSupplier) {
      setAmount(currentSupplier.pendingBalance.toString());
    }
  };

  if (!isOpen) return null;

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!supplierId) {
      newErrors.supplier = "Supplier is required.";
    }

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      newErrors.amount = "Payment amount must be greater than $0.";
    }

    if (!paymentDate) {
      newErrors.paymentDate = "Payment disbursement date is required.";
    }

    if (!referenceNumber.trim()) {
      newErrors.referenceNumber = "Payment reference number (UTR/Cheque/UPI ID) is required.";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    if (!currentSupplier) return;

    setIsSubmitting(true);
    try {
      const numAmount = parseFloat(amount);
      const allocatedBill = bills.find((b) => b.id === allocatedBillId);

      const voucherSeq = `VCH-PAY-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

      onRecordPayment({
        paymentNumber: voucherSeq,
        supplierId: currentSupplier.id,
        supplierName: currentSupplier.companyName,
        amount: numAmount,
        paymentDate,
        paymentMethod,
        referenceNumber: referenceNumber.trim(),
        allocatedBillId: allocatedBillId || undefined,
        allocatedBillNumber: allocatedBill?.billNumber,
        sourceAccount,
        notes: notes.trim() || undefined,
        recordedBy,
        status: "Completed",
      });

      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/70">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Record Vendor Disbursement</h2>
              <p className="text-xs text-slate-500">
                Log outbound AP payment voucher and reconcile vendor ledger
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Supplier Selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Select Supplier / Payee <span className="text-rose-500">*</span>
            </label>
            <select
              value={supplierId}
              onChange={(e) => {
                setSupplierId(e.target.value);
                setAllocatedBillId("");
                const found = suppliers.find((s) => s.id === e.target.value);
                if (found) setAmount(found.pendingBalance.toString());
              }}
              className={cn(
                "w-full px-3.5 py-2.5 text-sm rounded-lg border bg-white focus:outline-none focus:ring-2 transition-all",
                errors.supplier
                  ? "border-rose-300 focus:ring-rose-200"
                  : "border-slate-200 focus:ring-orange-100 focus:border-orange-500"
              )}
            >
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.companyName} — Pending: {formatCurrency(s.pendingBalance)} ({s.paymentTerms})
                </option>
              ))}
            </select>
          </div>

          {/* Supplier AP Summary Strip */}
          {currentSupplier && (
            <div className="p-3.5 rounded-xl bg-orange-50/60 border border-orange-200/80 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-orange-800">
                  Current Accounts Payable
                </span>
                <div className="text-lg font-bold text-orange-950">
                  {formatCurrency(currentSupplier.pendingBalance)}
                </div>
                <div className="text-xs text-orange-700">
                  Bank: {currentSupplier.bankDetails.bankName} (A/C: *
                  {currentSupplier.bankDetails.accountNumber.slice(-4)}) &bull; IFSC:{" "}
                  {currentSupplier.bankDetails.ifscOrSwiftCode}
                </div>
              </div>
              {currentSupplier.pendingBalance > 0 && (
                <button
                  type="button"
                  onClick={handlePayFullBalance}
                  className="px-3 py-1.5 text-xs font-semibold text-orange-700 bg-white border border-orange-300 hover:bg-orange-100/50 rounded-lg transition-colors shadow-2xs"
                >
                  Pay Full Balance
                </button>
              )}
            </div>
          )}

          {/* Bill Allocation (Optional) */}
          {pendingBillsForSupplier.length > 0 && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Allocate Against Purchase Bill (Optional)
              </label>
              <select
                value={allocatedBillId}
                onChange={(e) => handleBillSelect(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-orange-100 focus:border-orange-500"
              >
                <option value="">General On-Account / Oldest Unpaid Bill</option>
                {pendingBillsForSupplier.map((bill) => (
                  <option key={bill.id} value={bill.id}>
                    {bill.billNumber} ({bill.billDate}) — Due: {bill.dueDate} &bull; Balance:{" "}
                    {formatCurrency(bill.balanceAmount)} [{bill.status}]
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Payment Amount & Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Disbursement Amount ($) <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-2.5 text-slate-400 font-semibold">$</span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className={cn(
                    "w-full pl-8 pr-3.5 py-2 font-bold text-base rounded-lg border bg-white focus:outline-none focus:ring-2 transition-all",
                    errors.amount
                      ? "border-rose-300 focus:ring-rose-200"
                      : "border-slate-200 focus:ring-orange-100 focus:border-orange-500"
                  )}
                />
              </div>
              {errors.amount && (
                <p className="text-xs text-rose-500 mt-1">{errors.amount}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Disbursement Date <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                className={cn(
                  "w-full px-3.5 py-2 text-sm rounded-lg border bg-white focus:outline-none focus:ring-2 transition-all",
                  errors.paymentDate
                    ? "border-rose-300 focus:ring-rose-200"
                    : "border-slate-200 focus:ring-orange-100 focus:border-orange-500"
                )}
              />
              {errors.paymentDate && (
                <p className="text-xs text-rose-500 mt-1">{errors.paymentDate}</p>
              )}
            </div>
          </div>

          {/* Payment Method Selector Pills */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Payment Method <span className="text-rose-500">*</span>
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {PAYMENT_METHODS.map((method) => {
                const isActive = paymentMethod === method;
                return (
                  <button
                    key={method}
                    type="button"
                    onClick={() => handleMethodChange(method)}
                    className={cn(
                      "py-2 px-3 text-xs font-semibold rounded-lg border text-center transition-all",
                      isActive
                        ? "bg-orange-500 text-white border-orange-500 shadow-xs shadow-orange-500/20"
                        : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                    )}
                  >
                    {method}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Reference Number & Debiting Account */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {paymentMethod === "Cheque"
                  ? "Cheque Number"
                  : paymentMethod === "NEFT/RTGS"
                  ? "Bank UTR Transaction Number"
                  : paymentMethod === "UPI"
                  ? "UPI Transaction Reference"
                  : "Cash Voucher Serial"}{" "}
                <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={referenceNumber}
                onChange={(e) => setReferenceNumber(e.target.value)}
                placeholder="Reference identification"
                className={cn(
                  "w-full px-3.5 py-2 font-mono text-sm rounded-lg border bg-white focus:outline-none focus:ring-2 transition-all",
                  errors.referenceNumber
                    ? "border-rose-300 focus:ring-rose-200"
                    : "border-slate-200 focus:ring-orange-100 focus:border-orange-500"
                )}
              />
              {errors.referenceNumber && (
                <p className="text-xs text-rose-500 mt-1">{errors.referenceNumber}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Source Account Debited
              </label>
              <select
                value={sourceAccount}
                onChange={(e) => setSourceAccount(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-orange-100 focus:border-orange-500"
              >
                {SOURCE_ACCOUNTS.map((acc) => (
                  <option key={acc} value={acc}>
                    {acc}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Notes & Recorded By */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Disbursement Notes / Remarks
              </label>
              <input
                type="text"
                placeholder="e.g. Cleared through corporate internet banking"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-orange-100 focus:border-orange-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Recorded By (Accountant / Approver)
              </label>
              <input
                type="text"
                value={recordedBy}
                onChange={(e) => setRecordedBy(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-orange-100 focus:border-orange-500"
              />
            </div>
          </div>

          {/* Action Footer */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 text-sm font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 rounded-lg shadow-xs shadow-emerald-600/20 disabled:opacity-50 transition-colors flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              {isSubmitting ? "Processing..." : "Confirm & Disburse Payment"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
