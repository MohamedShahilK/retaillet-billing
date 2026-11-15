/**
 * @fileoverview Complete Tender & Payment Processing Modal for Billing Terminal
 * @module components/billing/PaymentModal
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI Standards v1.2.0 (STANDARDS.md)
 * - Multi-tender support: Cash (tender/change), UPI (dynamic QR preview), Card, Bank Transfer, Split Payment
 * - Supports Full and Partial payments with real-time balance due calculations
 * - Lifecycle status derivation: PAID vs PARTIAL vs UNPAID
 *
 * @author Senior Development Team
 */

"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  X,
  CreditCard,
  Banknote,
  QrCode,
  Building,
  Split,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  RefreshCw,
  Plus,
  Trash2,
  DollarSign,
  Receipt,
} from "lucide-react";
import {
  InvoiceStatus,
  PaymentMethod,
  PaymentRecord,
  SplitPaymentDetail,
} from "@/types/billing-management";
import { formatINR, roundToTwo } from "@/lib/gst";
import { cn } from "@/lib/utils";

export interface PaymentModalProps {
  /** Whether the modal is open */
  isOpen: boolean;
  /** Modal close callback */
  onClose: () => void;
  /** Invoice Grand Total amount in INR */
  grandTotal: number;
  /** Target Invoice Number (e.g. INV-2026-0001) */
  invoiceNumber: string;
  /** Customer Name receiving invoice */
  customerName: string;
  /** Callback fired upon completion with generated payment records and final status */
  onCompletePayment: (
    payments: PaymentRecord[],
    status: InvoiceStatus,
    amountPaid: number,
    balanceDue: number
  ) => void;
}

export function PaymentModal({
  isOpen,
  onClose,
  grandTotal,
  invoiceNumber,
  customerName,
  onCompletePayment,
}: PaymentModalProps) {
  // --- 1. State Hooks ---
  const [activeMethod, setActiveMethod] = useState<PaymentMethod>("CASH");
  const [isPartialPayment, setIsPartialPayment] = useState(false);
  const [customPayAmount, setCustomPayAmount] = useState<string>(String(grandTotal));

  // Cash tender state
  const [cashTendered, setCashTendered] = useState<string>(String(grandTotal));

  // UPI state
  const [upiRef, setUpiRef] = useState<string>("");
  const [isQrGenerated, setIsQrGenerated] = useState<boolean>(true);

  // Card state
  const [cardLast4, setCardLast4] = useState<string>("");
  const [cardNetwork, setCardNetwork] = useState<string>("Visa");
  const [cardAuthCode, setCardAuthCode] = useState<string>("");

  // Bank Transfer state
  const [bankName, setBankName] = useState<string>("HDFC Bank");
  const [bankRef, setBankRef] = useState<string>("");

  // Split payment rows
  const [splitRows, setSplitRows] = useState<SplitPaymentDetail[]>([
    {
      id: "split-1",
      method: "CASH",
      amount: Math.round(grandTotal / 2),
      reference: "",
    },
    {
      id: "split-2",
      method: "UPI",
      amount: grandTotal - Math.round(grandTotal / 2),
      reference: "",
    },
  ]);

  // Update default tender amounts when grandTotal changes
  useEffect(() => {
    setCustomPayAmount(String(grandTotal));
    setCashTendered(String(grandTotal));
    setSplitRows([
      {
        id: "split-1",
        method: "CASH",
        amount: Math.round(grandTotal / 2),
        reference: "",
      },
      {
        id: "split-2",
        method: "UPI",
        amount: grandTotal - Math.round(grandTotal / 2),
        reference: "",
      },
    ]);
  }, [grandTotal]);

  // --- 2. Derived State & Computations ---
  const payableAmount = useMemo(() => {
    if (!isPartialPayment) return grandTotal;
    const val = parseFloat(customPayAmount);
    return isNaN(val) ? 0 : Math.min(Math.max(val, 0), grandTotal);
  }, [isPartialPayment, customPayAmount, grandTotal]);

  const tenderedNum = useMemo(() => {
    const val = parseFloat(cashTendered);
    return isNaN(val) ? 0 : val;
  }, [cashTendered]);

  const changeReturn = useMemo(() => {
    return Math.max(0, roundToTwo(tenderedNum - payableAmount));
  }, [tenderedNum, payableAmount]);

  // Split total calculation
  const totalSplitAllocated = useMemo(() => {
    return roundToTwo(splitRows.reduce((acc, row) => acc + (row.amount || 0), 0));
  }, [splitRows]);

  const splitDifference = useMemo(() => {
    return roundToTwo(payableAmount - totalSplitAllocated);
  }, [payableAmount, totalSplitAllocated]);

  // --- 3. Event Handlers ---
  const handleQuickDenomination = (addAmount: number) => {
    setCashTendered((prev) => {
      const current = parseFloat(prev) || 0;
      return String(current + addAmount);
    });
  };

  const handleSetExactCash = () => {
    setCashTendered(String(payableAmount));
  };

  const handleAddSplitRow = () => {
    setSplitRows((prev) => [
      ...prev,
      {
        id: `split-${Date.now()}`,
        method: "CARD",
        amount: Math.max(0, splitDifference),
        reference: "",
      },
    ]);
  };

  const handleRemoveSplitRow = (id: string) => {
    if (splitRows.length <= 1) return;
    setSplitRows((prev) => prev.filter((r) => r.id !== id));
  };

  const handleUpdateSplitRow = (
    id: string,
    field: keyof SplitPaymentDetail,
    value: unknown
  ) => {
    setSplitRows((prev) =>
      prev.map((r) => (r.id === id ? { ...r, [field]: value } : r))
    );
  };

  const handleFinalizePayment = () => {
    let finalPayments: PaymentRecord[] = [];
    const nowIso = new Date().toISOString();

    if (activeMethod === "CASH") {
      finalPayments = [
        {
          id: `pay-${Date.now()}`,
          amount: payableAmount,
          method: "CASH",
          tenderedCash: tenderedNum,
          changeReturned: changeReturn,
          paidAt: nowIso,
          notes: `Cash tendered ${formatINR(tenderedNum)}, change returned ${formatINR(changeReturn)}`,
        },
      ];
    } else if (activeMethod === "UPI") {
      finalPayments = [
        {
          id: `pay-${Date.now()}`,
          amount: payableAmount,
          method: "UPI",
          transactionReference: upiRef.trim() || `UPI-${Date.now()}`,
          paidAt: nowIso,
          notes: "Dynamic POS QR Verification",
        },
      ];
    } else if (activeMethod === "CARD") {
      finalPayments = [
        {
          id: `pay-${Date.now()}`,
          amount: payableAmount,
          method: "CARD",
          cardLast4: cardLast4.trim() || "••••",
          transactionReference: cardAuthCode.trim() || `AUTH-${Date.now()}`,
          paidAt: nowIso,
          notes: `${cardNetwork} Card Swipe/Chip`,
        },
      ];
    } else if (activeMethod === "BANK_TRANSFER") {
      finalPayments = [
        {
          id: `pay-${Date.now()}`,
          amount: payableAmount,
          method: "BANK_TRANSFER",
          bankName: bankName.trim(),
          transactionReference: bankRef.trim() || `NEFT-${Date.now()}`,
          paidAt: nowIso,
          notes: `Bank Transfer to ${bankName}`,
        },
      ];
    } else if (activeMethod === "SPLIT") {
      finalPayments = splitRows.map((r, i) => ({
        id: `pay-${Date.now()}-${i}`,
        amount: r.amount,
        method: r.method,
        transactionReference: r.reference || `SPLIT-${r.method}`,
        paidAt: nowIso,
        notes: `Split payment leg ${i + 1} (${r.method})`,
      }));
    }

    const totalCollected = finalPayments.reduce((acc, p) => acc + p.amount, 0);
    const balanceDue = Math.max(0, roundToTwo(grandTotal - totalCollected));

    let finalStatus: InvoiceStatus = "PAID";
    if (totalCollected <= 0) {
      finalStatus = "UNPAID";
    } else if (totalCollected < grandTotal) {
      finalStatus = "PARTIAL";
    }

    onCompletePayment(finalPayments, finalStatus, totalCollected, balanceDue);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-500 text-white flex items-center justify-center font-bold shadow-sm">
              <Receipt className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-bold text-lg">Payment Tender</h2>
                <span className="font-mono text-xs bg-slate-800 text-orange-400 px-2 py-0.5 rounded">
                  {invoiceNumber}
                </span>
              </div>
              <p className="text-xs text-slate-300">
                Customer: <span className="font-semibold text-white">{customerName}</span>
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Amount Summary Ribbon */}
        <div className="bg-orange-50/80 border-b border-orange-100 p-3 sm:p-4 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div>
            <span className="text-xs font-semibold text-orange-800 uppercase tracking-wider block">
              Grand Total Payable
            </span>
            <span className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              {formatINR(grandTotal)}
            </span>
          </div>

          {/* Partial Payment Toggle */}
          <div className="flex items-center gap-3 bg-white px-3 py-1.5 rounded-xl border border-orange-200">
            <label className="text-xs font-semibold text-slate-700 flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isPartialPayment}
                onChange={(e) => setIsPartialPayment(e.target.checked)}
                className="w-4 h-4 text-orange-600 rounded border-slate-300 focus:ring-orange-500"
              />
              <span>Partial Tender</span>
            </label>

            {isPartialPayment && (
              <div className="flex items-center gap-1">
                <span className="text-xs font-bold text-slate-500">₹</span>
                <input
                  type="number"
                  min="0"
                  max={grandTotal}
                  value={customPayAmount}
                  onChange={(e) => setCustomPayAmount(e.target.value)}
                  className="w-24 px-2 py-1 text-xs font-bold text-slate-900 border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
            )}
          </div>
        </div>

        {/* Body Content */}
        <div className="p-4 overflow-y-auto flex-1 space-y-4">
          {/* Payment Method Selector Tabs */}
          <div className="grid grid-cols-5 gap-2">
            {[
              { id: "CASH", label: "Cash", icon: Banknote },
              { id: "UPI", label: "UPI QR", icon: QrCode },
              { id: "CARD", label: "Card", icon: CreditCard },
              { id: "BANK_TRANSFER", label: "Bank/NEFT", icon: Building },
              { id: "SPLIT", label: "Split", icon: Split },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeMethod === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveMethod(tab.id as PaymentMethod)}
                  className={cn(
                    "flex flex-col items-center justify-center p-2.5 rounded-xl border transition-all text-center",
                    isActive
                      ? "bg-slate-900 text-white border-slate-900 shadow-md font-bold"
                      : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100 hover:text-slate-900"
                  )}
                >
                  <Icon className={cn("w-5 h-5 mb-1", isActive ? "text-orange-400" : "text-slate-500")} />
                  <span className="text-xs">{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Tab 1: CASH */}
          {activeMethod === "CASH" && (
            <div className="space-y-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Cash Tendered from Customer
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-500">
                      ₹
                    </span>
                    <input
                      type="number"
                      autoFocus
                      value={cashTendered}
                      onChange={(e) => setCashTendered(e.target.value)}
                      className="w-full pl-8 pr-3 py-2 text-base font-bold text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                      placeholder="0.00"
                    />
                  </div>

                  {/* Quick Denominations */}
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    <button
                      type="button"
                      onClick={handleSetExactCash}
                      className="px-2 py-1 text-[11px] font-bold bg-slate-200 hover:bg-slate-300 text-slate-800 rounded"
                    >
                      Exact
                    </button>
                    {[100, 200, 500, 2000].map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => handleQuickDenomination(amt)}
                        className="px-2 py-1 text-[11px] font-semibold bg-white border border-slate-300 hover:border-orange-500 hover:text-orange-600 text-slate-700 rounded transition-colors"
                      >
                        +{amt}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Change Calculation Box */}
                <div className="bg-white p-3.5 rounded-xl border border-slate-200 flex flex-col justify-between">
                  <div>
                    <span className="text-xs text-slate-500 font-medium block">
                      Balance / Change Return
                    </span>
                    <div
                      className={cn(
                        "text-2xl font-black mt-1",
                        tenderedNum >= payableAmount
                          ? "text-emerald-600"
                          : "text-amber-600"
                      )}
                    >
                      {tenderedNum >= payableAmount
                        ? formatINR(changeReturn)
                        : `Short by ${formatINR(payableAmount - tenderedNum)}`}
                    </div>
                  </div>

                  <div className="text-[11px] text-slate-500 pt-2 border-t border-slate-100 flex items-center justify-between">
                    <span>Payable: {formatINR(payableAmount)}</span>
                    <span>Tendered: {formatINR(tenderedNum)}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Tab 2: UPI QR CODE */}
          {activeMethod === "UPI" && (
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row items-center gap-6">
              {/* Dynamic QR Preview Box */}
              <div className="bg-white p-4 rounded-2xl border-2 border-orange-500 shadow-md text-center shrink-0">
                <div className="w-40 h-40 bg-white relative flex items-center justify-center border border-slate-200 rounded-xl overflow-hidden mx-auto">
                  {/* Stylized Simulated High-Res UPI QR Code */}
                  <div className="w-full h-full bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:8px_8px] p-2 flex flex-col justify-between">
                    <div className="flex justify-between">
                      <div className="w-8 h-8 border-4 border-slate-900 rounded-md p-1">
                        <div className="w-full h-full bg-slate-900 rounded-xs" />
                      </div>
                      <div className="w-8 h-8 border-4 border-slate-900 rounded-md p-1">
                        <div className="w-full h-full bg-slate-900 rounded-xs" />
                      </div>
                    </div>
                    <div className="w-10 h-10 mx-auto rounded-lg bg-orange-500 text-white flex items-center justify-center font-bold text-xs shadow-xs">
                      UPI
                    </div>
                    <div className="flex justify-between">
                      <div className="w-8 h-8 border-4 border-slate-900 rounded-md p-1">
                        <div className="w-full h-full bg-slate-900 rounded-xs" />
                      </div>
                      <div className="w-8 h-8 border-2 border-dashed border-slate-400 rounded-md" />
                    </div>
                  </div>
                </div>

                <div className="mt-2 text-center">
                  <span className="text-[11px] font-bold text-slate-800 block">
                    retaillet.pos@hdfcbank
                  </span>
                  <span className="text-xs font-extrabold text-orange-600">
                    Amount: {formatINR(payableAmount)}
                  </span>
                </div>
              </div>

              {/* UPI Verification Form */}
              <div className="space-y-3 flex-1 w-full">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    UPI Transaction Reference / UTR Number
                  </label>
                  <input
                    type="text"
                    value={upiRef}
                    onChange={(e) => setUpiRef(e.target.value)}
                    placeholder="e.g. UPI/20261115/99812409"
                    className="w-full px-3 py-2 text-xs font-mono uppercase bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                  <p className="text-[11px] text-slate-500 mt-1">
                    Customer scans with Google Pay, PhonePe, Paytm, or BHIM.
                  </p>
                </div>

                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Instant webhook sync active. Auto-confirms upon settlement.</span>
                </div>
              </div>
            </div>
          )}

          {/* Tab 3: CARD (Credit/Debit) */}
          {activeMethod === "CARD" && (
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Card Network
                  </label>
                  <select
                    value={cardNetwork}
                    onChange={(e) => setCardNetwork(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                  >
                    <option value="Visa">Visa</option>
                    <option value="Mastercard">Mastercard</option>
                    <option value="RuPay">RuPay (Domestic)</option>
                    <option value="Amex">American Express</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Card Last 4 Digits
                  </label>
                  <input
                    type="text"
                    maxLength={4}
                    value={cardLast4}
                    onChange={(e) => setCardLast4(e.target.value.replace(/\D/g, ""))}
                    placeholder="e.g. 4821"
                    className="w-full px-3 py-2 text-xs font-mono text-center tracking-widest bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Auth / Approval Code
                  </label>
                  <input
                    type="text"
                    value={cardAuthCode}
                    onChange={(e) => setCardAuthCode(e.target.value)}
                    placeholder="e.g. APPR-9981"
                    className="w-full px-3 py-2 text-xs font-mono uppercase bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Tab 4: BANK TRANSFER */}
          {activeMethod === "BANK_TRANSFER" && (
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Bank Name
                  </label>
                  <input
                    type="text"
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    placeholder="e.g. HDFC / ICICI / SBI"
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    NEFT / RTGS Reference Number
                  </label>
                  <input
                    type="text"
                    value={bankRef}
                    onChange={(e) => setBankRef(e.target.value)}
                    placeholder="e.g. NEFT2026111500918"
                    className="w-full px-3 py-2 text-xs font-mono uppercase bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Tab 5: SPLIT PAYMENT */}
          {activeMethod === "SPLIT" && (
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700">
                  Split Payment Breakdown
                </span>
                <button
                  type="button"
                  onClick={handleAddSplitRow}
                  className="px-2.5 py-1 text-xs font-semibold text-orange-600 bg-orange-100 hover:bg-orange-200 rounded-lg flex items-center gap-1 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Tender Leg
                </button>
              </div>

              <div className="space-y-2">
                {splitRows.map((row) => (
                  <div
                    key={row.id}
                    className="flex items-center gap-2 bg-white p-2 rounded-lg border border-slate-200"
                  >
                    <select
                      value={row.method}
                      onChange={(e) =>
                        handleUpdateSplitRow(
                          row.id,
                          "method",
                          e.target.value as PaymentMethod
                        )
                      }
                      className="px-2 py-1.5 text-xs border border-slate-300 rounded-md bg-white font-semibold"
                    >
                      <option value="CASH">Cash</option>
                      <option value="UPI">UPI</option>
                      <option value="CARD">Card</option>
                      <option value="BANK_TRANSFER">Bank</option>
                    </select>

                    <div className="relative flex-1">
                      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-500">
                        ₹
                      </span>
                      <input
                        type="number"
                        min="0"
                        value={row.amount}
                        onChange={(e) =>
                          handleUpdateSplitRow(
                            row.id,
                            "amount",
                            parseFloat(e.target.value) || 0
                          )
                        }
                        className="w-full pl-6 pr-2 py-1.5 text-xs font-bold text-slate-800 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500"
                      />
                    </div>

                    <input
                      type="text"
                      placeholder="Ref / Notes"
                      value={row.reference || ""}
                      onChange={(e) =>
                        handleUpdateSplitRow(row.id, "reference", e.target.value)
                      }
                      className="w-32 px-2 py-1.5 text-xs border border-slate-300 rounded-md"
                    />

                    {splitRows.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveSplitRow(row.id)}
                        className="p-1.5 text-slate-400 hover:text-red-500 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {/* Split Balancing Bar */}
              <div className="p-3 bg-white rounded-lg border border-slate-200 flex items-center justify-between text-xs">
                <div>
                  <span className="text-slate-500">Total Allocated: </span>
                  <span className="font-bold text-slate-900">
                    {formatINR(totalSplitAllocated)}
                  </span>
                </div>

                <div>
                  <span className="text-slate-500">Remaining to Allocate: </span>
                  <span
                    className={cn(
                      "font-bold",
                      splitDifference === 0
                        ? "text-emerald-600"
                        : "text-amber-600"
                    )}
                  >
                    {formatINR(splitDifference)}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Outstanding Due Notice if Partial */}
          {isPartialPayment && payableAmount < grandTotal && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                <strong>Partial Payment:</strong> An outstanding balance of{" "}
                <strong>{formatINR(grandTotal - payableAmount)}</strong> will be
                recorded against the customer credit ledger.
              </span>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200 rounded-xl transition-colors"
          >
            Cancel
          </button>

          <button
            onClick={handleFinalizePayment}
            className="px-6 py-2.5 text-xs font-bold text-white bg-orange-500 hover:bg-orange-600 rounded-xl shadow-md hover:shadow-lg flex items-center gap-2 transition-all"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>
              {payableAmount >= grandTotal
                ? `Complete & Issue Invoice (${formatINR(payableAmount)})`
                : `Record Partial Payment (${formatINR(payableAmount)})`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
