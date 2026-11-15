/**
 * @fileoverview Record Customer Payment Modal & Receipt Generator
 * @module components/customers/RecordCustomerPaymentModal
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI Standards v1.2.0 (STANDARDS.md)
 * - Collects payments via Cash, UPI, Card, Bank Transfer, Cheque against outstanding dues.
 * - Dynamic validation preventing overpayment or negative amounts.
 * - Auto-generates branded, printable settlement receipts with real-time balance reconciliation.
 *
 * @author Senior Development Team
 */

"use client";

import React, { useState, useEffect } from "react";
import {
  X,
  CreditCard,
  QrCode,
  Banknote,
  Building2,
  FileCheck2,
  Printer,
  CheckCircle2,
  AlertCircle,
  Receipt,
  User,
  ArrowRight,
} from "lucide-react";
import {
  Customer,
  CustomerPaymentReceipt,
  PaymentMode,
} from "@/types/customer-management";
import { cn, formatCurrency, formatDate } from "@/lib/utils";

/**
 * Props for RecordCustomerPaymentModal
 */
export interface RecordCustomerPaymentModalProps {
  /** Target customer profile */
  customer: Customer | null;
  /** Whether the modal is visible */
  isOpen: boolean;
  /** Callback to close modal */
  onClose: () => void;
  /** Callback fired with newly generated receipt upon successful payment */
  onPaymentSuccess: (receipt: CustomerPaymentReceipt, updatedCustomer: Customer) => void;
}

/**
 * Modal for collecting dues against outstanding customer balance
 */
export function RecordCustomerPaymentModal({
  customer,
  isOpen,
  onClose,
  onPaymentSuccess,
}: RecordCustomerPaymentModalProps) {
  // --- 1. Form States ---
  const [amount, setAmount] = useState<string>("");
  const [paymentMode, setPaymentMode] = useState<PaymentMode>("UPI");
  const [transactionReference, setTransactionReference] = useState<string>("");
  const [notes, setNotes] = useState<string>("");
  const [paymentDate, setPaymentDate] = useState<string>(
    new Date().toISOString().split("T")[0]
  );
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Success view state with receipt preview
  const [generatedReceipt, setGeneratedReceipt] = useState<CustomerPaymentReceipt | null>(
    null
  );

  // Sync state when customer changes
  useEffect(() => {
    if (customer) {
      setAmount(customer.outstandingBalance > 0 ? String(customer.outstandingBalance) : "");
      setPaymentMode("UPI");
      setTransactionReference("");
      setNotes("");
      setError(null);
      setGeneratedReceipt(null);
      setPaymentDate(new Date().toISOString().split("T")[0]);
    }
  }, [customer]);

  if (!isOpen || !customer) return null;

  const outstanding = customer.outstandingBalance;
  const numAmount = parseFloat(amount) || 0;
  const remainingBalance = Math.max(0, outstanding - numAmount);

  // --- 2. Action Handlers ---
  const handleQuickFill = (type: "full" | "half" | "round") => {
    if (type === "full") {
      setAmount(String(outstanding));
    } else if (type === "half") {
      setAmount(String(Math.round(outstanding / 2)));
    } else if (type === "round") {
      setAmount(String(Math.floor(outstanding / 100) * 100 || outstanding));
    }
    setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (numAmount <= 0) {
      setError("Please specify a valid payment amount greater than zero.");
      return;
    }

    if (numAmount > outstanding) {
      setError(
        `Payment amount (${formatCurrency(numAmount)}) exceeds the total outstanding balance (${formatCurrency(outstanding)}).`
      );
      return;
    }

    if (paymentMode !== "Cash" && !transactionReference.trim()) {
      setError(`Please provide a transaction reference or UTR/Auth number for ${paymentMode} settlements.`);
      return;
    }

    setIsSubmitting(true);

    try {
      // Generate unique receipt number
      const randomSuffix = Math.floor(1000 + Math.random() * 9000);
      const receiptNumber = `RCPT-${new Date().getFullYear()}-${randomSuffix}`;
      const receiptId = `rcpt-${Date.now()}`;

      const receipt: CustomerPaymentReceipt = {
        id: receiptId,
        receiptNumber,
        customerId: customer.id,
        customerName: customer.name,
        date: new Date().toISOString(),
        amount: numAmount,
        paymentMode,
        transactionReference: transactionReference.trim() || undefined,
        notes: notes.trim() || undefined,
        receivedBy: "Retaillet Cashier",
        balanceAfterPayment: remainingBalance,
      };

      const updatedCustomer: Customer = {
        ...customer,
        outstandingBalance: remainingBalance,
        totalPurchases: customer.totalPurchases, // lifetime purchases remain intact
        updatedAt: new Date().toISOString(),
      };

      setGeneratedReceipt(receipt);
      onPaymentSuccess(receipt, updatedCustomer);
    } catch {
      setError("An unexpected error occurred while generating payment receipt.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center shrink-0">
              <Receipt className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {generatedReceipt ? "Payment Receipt Generated" : "Record Customer Payment"}
              </h2>
              <p className="text-xs text-slate-500">
                {customer.name} • {customer.customerType}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {generatedReceipt ? (
            /* --- Success View: Printable Receipt --- */
            <div className="space-y-5">
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div className="text-xs text-emerald-900">
                  <p className="font-bold">Payment Successfully Recorded!</p>
                  <p className="mt-0.5 text-emerald-700">
                    Accounts receivable ledger has been credited with {formatCurrency(generatedReceipt.amount)}.
                  </p>
                </div>
              </div>

              {/* Styled Receipt Card */}
              <div
                id="printable-payment-receipt"
                className="p-5 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/70 space-y-4 print:p-0 print:border-none print:bg-white"
              >
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-orange-600">
                      Retaillet POS & CRM
                    </span>
                    <h3 className="text-sm font-extrabold text-slate-900">Payment Voucher</h3>
                  </div>
                  <div className="text-right">
                    <div className="font-mono text-xs font-bold text-slate-700">
                      {generatedReceipt.receiptNumber}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {formatDate(generatedReceipt.date, true)}
                    </div>
                  </div>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Customer:</span>
                    <span className="font-bold text-slate-900">{customer.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Mobile:</span>
                    <span className="text-slate-700">{customer.mobile}</span>
                  </div>
                  {customer.gstin && (
                    <div className="flex justify-between">
                      <span className="text-slate-500">GSTIN:</span>
                      <span className="font-mono text-slate-700">{customer.gstin}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-slate-500">Payment Mode:</span>
                    <span className="font-semibold text-slate-800">{generatedReceipt.paymentMode}</span>
                  </div>
                  {generatedReceipt.transactionReference && (
                    <div className="flex justify-between">
                      <span className="text-slate-500">Ref / UTR:</span>
                      <span className="font-mono text-slate-700">
                        {generatedReceipt.transactionReference}
                      </span>
                    </div>
                  )}
                </div>

                {/* Amount Highlight */}
                <div className="p-3 rounded-xl bg-white border border-slate-200 flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700">Amount Paid</span>
                  <span className="text-lg font-black text-emerald-600">
                    {formatCurrency(generatedReceipt.amount, true)}
                  </span>
                </div>

                <div className="flex justify-between text-xs pt-1 border-t border-slate-200">
                  <span className="text-slate-500">Updated Remaining Balance:</span>
                  <span className="font-bold text-slate-900">
                    {formatCurrency(generatedReceipt.balanceAfterPayment || 0, true)}
                  </span>
                </div>

                {generatedReceipt.notes && (
                  <p className="text-[11px] text-slate-400 italic">
                    Notes: {generatedReceipt.notes}
                  </p>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={handlePrint}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-semibold text-xs hover:bg-slate-50 transition-colors"
                >
                  <Printer className="w-4 h-4 text-slate-500" />
                  <span>Print Receipt</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 px-4 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-semibold text-xs transition-colors shadow-xs"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            /* --- Collection Form View --- */
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Customer Account Summary Card */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500 flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-slate-400" />
                    Customer Account
                  </span>
                  <span className="font-bold text-slate-800">{customer.name}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">Current Outstanding Balance:</span>
                  <span className="text-sm font-extrabold text-rose-600">
                    {formatCurrency(outstanding, true)}
                  </span>
                </div>
                {customer.creditLimit > 0 && (
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>Credit Limit:</span>
                    <span>{formatCurrency(customer.creditLimit)}</span>
                  </div>
                )}
              </div>

              {/* Error Message */}
              {error && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* Payment Amount Input */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-slate-700">
                    Payment Amount Received ($) <span className="text-rose-500">*</span>
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleQuickFill("full")}
                      className="px-2 py-0.5 text-[10px] font-semibold rounded-md bg-orange-50 text-orange-700 hover:bg-orange-100 transition-colors"
                    >
                      Full ({formatCurrency(outstanding)})
                    </button>
                    {outstanding > 100 && (
                      <button
                        type="button"
                        onClick={() => handleQuickFill("half")}
                        className="px-2 py-0.5 text-[10px] font-semibold rounded-md bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors"
                      >
                        50%
                      </button>
                    )}
                  </div>
                </div>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-sm">
                    $
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max={outstanding}
                    value={amount}
                    onChange={(e) => {
                      setAmount(e.target.value);
                      setError(null);
                    }}
                    placeholder="0.00"
                    className="w-full pl-8 pr-4 py-2.5 rounded-xl border border-slate-300 text-slate-900 font-bold text-base focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                    required
                  />
                </div>
                <div className="flex items-center justify-between mt-1 text-[11px] text-slate-500">
                  <span>Balance remaining after payment:</span>
                  <span className="font-semibold text-slate-800">
                    {formatCurrency(remainingBalance, true)}
                  </span>
                </div>
              </div>

              {/* Payment Mode Selector */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Payment Method <span className="text-rose-500">*</span>
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                  {(
                    [
                      { mode: "UPI", icon: QrCode },
                      { mode: "Cash", icon: Banknote },
                      { mode: "Card", icon: CreditCard },
                      { mode: "Bank Transfer", icon: Building2 },
                      { mode: "Cheque", icon: FileCheck2 },
                    ] as const
                  ).map(({ mode, icon: Icon }) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setPaymentMode(mode as PaymentMode)}
                      className={cn(
                        "flex flex-col items-center justify-center p-2.5 rounded-xl border text-xs font-semibold transition-all",
                        paymentMode === mode
                          ? "border-orange-500 bg-orange-50 text-orange-700 shadow-xs"
                          : "border-slate-200 hover:border-slate-300 bg-white text-slate-600"
                      )}
                    >
                      <Icon className="w-4 h-4 mb-1" />
                      <span className="truncate w-full text-center text-[11px]">{mode}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Reference / UTR Number */}
              {paymentMode !== "Cash" && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {paymentMode === "UPI" && "UPI Reference / UTR Number"}
                    {paymentMode === "Card" && "Card Auth Code / Last 4 Digits"}
                    {paymentMode === "Bank Transfer" && "NEFT / RTGS Reference Number"}
                    {paymentMode === "Cheque" && "Cheque Number & Issuing Bank"}
                    <span className="text-rose-500"> *</span>
                  </label>
                  <input
                    type="text"
                    value={transactionReference}
                    onChange={(e) => setTransactionReference(e.target.value)}
                    placeholder={
                      paymentMode === "UPI"
                        ? "e.g., 400812391024"
                        : paymentMode === "Card"
                        ? "e.g., AUTH-9921 (Visa 4821)"
                        : paymentMode === "Bank Transfer"
                        ? "e.g., HDFC-NEFT-20240105"
                        : "e.g., CHQ #102945 (SBI)"
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500"
                    required
                  />
                </div>
              )}

              {/* Date & Cashier Notes */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Receipt Date
                  </label>
                  <input
                    type="date"
                    value={paymentDate}
                    onChange={(e) => setPaymentDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Notes / Memo
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Optional remarks"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-semibold text-xs hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || outstanding <= 0}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 disabled:bg-slate-300 text-white font-semibold text-xs transition-colors shadow-xs"
                >
                  {isSubmitting ? (
                    "Processing Payment..."
                  ) : (
                    <>
                      <span>Record {formatCurrency(numAmount || 0)} Payment</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
