/**
 * @fileoverview Complete Printable & Downloadable GST Tax Invoice & POS Receipt Modal
 * @module components/billing/GSTInvoiceViewModal
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI & Statutory Tax Standards v1.2.0 (STANDARDS.md)
 * - Dual-format rendering: Full statutory A4 GST Tax Invoice and 80mm POS Thermal Receipt
 * - Comprehensive Indian GST compliance: Business/Customer GSTIN, PAN, Place of Supply,
 *   HSN/SAC summary table, Intra (CGST+SGST) vs Inter-State (IGST) split, and Amount in Words.
 * - Native browser printing with @media print stylesheet preservation and PDF export.
 *
 * @author Senior Development Team
 */

"use client";

import React, { useState } from "react";
import {
  X,
  Printer,
  Download,
  Share2,
  FileText,
  Receipt,
  CheckCircle2,
  Building,
  QrCode,
  ShieldCheck,
  Copy,
  Check,
} from "lucide-react";
import { Invoice } from "@/types/billing-management";
import { formatINR, formatIndianDate, numberToIndianWords } from "@/lib/gst";
import { generateInvoicePdf } from "@/lib/pdf/generateInvoicePdf";
import { cn } from "@/lib/utils";

export interface GSTInvoiceViewModalProps {
  /** Target Invoice object to render */
  invoice: Invoice | null;
  /** Whether modal is open */
  isOpen: boolean;
  /** Modal close callback */
  onClose: () => void;
}

export function GSTInvoiceViewModal({
  invoice,
  isOpen,
  onClose,
}: GSTInvoiceViewModalProps) {
  // --- 1. State Hooks ---
  const [formatMode, setFormatMode] = useState<"A4" | "THERMAL">("A4");
  const [copyStatus, setCopyStatus] = useState<boolean>(false);

  if (!isOpen || !invoice) return null;

  const isInterState = invoice.placeOfSupplyCode !== invoice.business.stateCode;
  const isPaid = invoice.status === "PAID";
  const amountWords = numberToIndianWords(invoice.grandTotal);

  // --- 2. Action Handlers ---
  const handlePrint = () => {
    window.print();
  };

  const handleCopyInvoiceNumber = () => {
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(invoice.invoiceNumber);
      setCopyStatus(true);
      setTimeout(() => setCopyStatus(false), 2000);
    }
  };

  const handleDownloadPdf = () => {
    generateInvoicePdf(invoice);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto print:p-0 print:bg-white print:static">
      {/* Print-specific style block */}
      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #printable-invoice-container,
          #printable-invoice-container * {
            visibility: visible;
          }
          #printable-invoice-container {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            margin: 0;
            padding: 10mm;
            background: white !important;
            color: black !important;
            box-shadow: none !important;
            border: none !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl overflow-hidden my-auto flex flex-col max-h-[95vh] print:max-h-none print:shadow-none print:border-none print:rounded-none">
        {/* Modal Top Control Bar (Hidden during native print) */}
        <div className="p-3.5 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3 shrink-0 no-print">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-orange-500 rounded-lg text-white">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-base">GST Tax Invoice Viewer</span>
                <span className="font-mono text-xs bg-slate-800 text-orange-400 px-2 py-0.5 rounded border border-slate-700">
                  {invoice.invoiceNumber}
                </span>
                <button
                  onClick={handleCopyInvoiceNumber}
                  title="Copy invoice number"
                  className="text-slate-400 hover:text-white"
                >
                  {copyStatus ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
              <span className="text-xs text-slate-300">
                Issued on {formatIndianDate(invoice.invoiceDate)} • Cashier:{" "}
                {invoice.cashierName || "Terminal 01"}
              </span>
            </div>
          </div>

          {/* Action buttons & Format Toggle */}
          <div className="flex items-center gap-2">
            {/* Format toggle: A4 vs Thermal */}
            <div className="bg-slate-800 p-0.5 rounded-lg flex items-center border border-slate-700 text-xs">
              <button
                onClick={() => setFormatMode("A4")}
                className={cn(
                  "px-2.5 py-1 rounded-md font-semibold transition-colors flex items-center gap-1",
                  formatMode === "A4"
                    ? "bg-orange-500 text-white"
                    : "text-slate-400 hover:text-white"
                )}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>A4 Tax Invoice</span>
              </button>
              <button
                onClick={() => setFormatMode("THERMAL")}
                className={cn(
                  "px-2.5 py-1 rounded-md font-semibold transition-colors flex items-center gap-1",
                  formatMode === "THERMAL"
                    ? "bg-orange-500 text-white"
                    : "text-slate-400 hover:text-white"
                )}
              >
                <Receipt className="w-3.5 h-3.5" />
                <span>80mm Thermal</span>
              </button>
            </div>

            {/* Print / Save PDF Button */}
            <button
              onClick={handlePrint}
              className="px-3 py-1.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg flex items-center gap-1.5 shadow-xs transition-colors"
            >
              <Printer className="w-4 h-4" />
              <span>Print / Save PDF</span>
            </button>

            {/* Download PDF Button */}
            <button
              onClick={handleDownloadPdf}
              className="px-3 py-1.5 text-xs font-semibold text-slate-200 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg flex items-center gap-1.5 transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>Download PDF</span>
            </button>

            {/* Close */}
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors ml-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Scrollable Canvas */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 bg-slate-100 print:bg-white print:p-0">
          <div
            id="printable-invoice-container"
            className={cn(
              "mx-auto bg-white transition-all",
              formatMode === "A4"
                ? "max-w-3xl p-6 sm:p-8 rounded-xl shadow-lg border border-slate-200 print:p-0 print:border-none print:shadow-none"
                : "max-w-md p-4 sm:p-6 rounded-xl shadow-lg border border-slate-200 font-mono text-xs print:p-0 print:border-none print:shadow-none"
            )}
          >
            {/* FORMAT 1: A4 STATUTORY GST TAX INVOICE */}
            {formatMode === "A4" ? (
              <div className="space-y-6 text-slate-800">
                {/* 1. Header & Title */}
                <div className="border-b-2 border-slate-900 pb-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                          {invoice.business.name}
                        </span>
                      </div>
                      {invoice.business.tradeName && (
                        <p className="text-xs text-orange-600 font-bold uppercase tracking-wider mt-0.5">
                          {invoice.business.tradeName}
                        </p>
                      )}
                      <p className="text-xs text-slate-600 mt-1 max-w-md">
                        {invoice.business.address}, {invoice.business.city} -{" "}
                        {invoice.business.pincode}, {invoice.business.state} (State
                        Code: {invoice.business.stateCode})
                      </p>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 mt-1">
                        <span>
                          <strong>GSTIN:</strong>{" "}
                          <span className="font-mono">{invoice.business.gstin}</span>
                        </span>
                        <span>
                          <strong>PAN:</strong>{" "}
                          <span className="font-mono">{invoice.business.pan}</span>
                        </span>
                        <span>
                          <strong>Phone:</strong> {invoice.business.phone}
                        </span>
                        {invoice.business.fssaiNumber && (
                          <span>
                            <strong>FSSAI:</strong> {invoice.business.fssaiNumber}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="inline-block bg-slate-900 text-white px-3 py-1 rounded text-xs font-black tracking-widest uppercase mb-1">
                        TAX INVOICE
                      </div>
                      <p className="text-[11px] font-semibold text-slate-500">
                        (Original for Recipient)
                      </p>

                      <div className="mt-2 text-right">
                        <span
                          className={cn(
                            "px-2.5 py-0.5 rounded-full text-xs font-extrabold uppercase",
                            isPaid
                              ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                              : invoice.status === "PARTIAL"
                              ? "bg-amber-100 text-amber-800 border border-amber-300"
                              : "bg-red-100 text-red-800 border border-red-300"
                          )}
                        >
                          {invoice.status}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 2. Metadata Grid: Invoice No, Dates, Place of Supply */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3 rounded-lg border border-slate-200 text-xs">
                  <div>
                    <span className="text-slate-500 block">Invoice Number:</span>
                    <span className="font-bold font-mono text-slate-900">
                      {invoice.invoiceNumber}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Invoice Date:</span>
                    <span className="font-bold text-slate-900">
                      {formatIndianDate(invoice.invoiceDate)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Place of Supply:</span>
                    <span className="font-bold text-slate-900">
                      {invoice.placeOfSupply} ({invoice.placeOfSupplyCode})
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Reverse Charge:</span>
                    <span className="font-bold text-slate-900">
                      {invoice.reverseCharge ? "YES" : "NO"}
                    </span>
                  </div>
                </div>

                {/* 3. Customer & Billing Addresses */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="p-3 rounded-lg border border-slate-200 bg-white">
                    <span className="font-bold text-slate-900 block pb-1 border-b border-slate-100 uppercase text-[11px] tracking-wider text-slate-500">
                      Billed To (Customer Details)
                    </span>
                    <div className="mt-2 space-y-0.5">
                      <p className="font-bold text-sm text-slate-900">
                        {invoice.customer.name}
                      </p>
                      <p className="text-slate-600">
                        {invoice.customer.billingAddress}
                      </p>
                      <p className="text-slate-600">
                        {invoice.customer.city}, {invoice.customer.state} -{" "}
                        {invoice.customer.pincode}
                      </p>
                      <p className="text-slate-600">
                        <strong>Phone:</strong> {invoice.customer.mobile}
                      </p>
                      {invoice.customer.gstin && (
                        <p className="text-slate-800">
                          <strong>GSTIN:</strong>{" "}
                          <span className="font-mono font-bold">
                            {invoice.customer.gstin}
                          </span>
                        </p>
                      )}
                      {invoice.customer.pan && (
                        <p className="text-slate-800">
                          <strong>PAN:</strong>{" "}
                          <span className="font-mono">{invoice.customer.pan}</span>
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="p-3 rounded-lg border border-slate-200 bg-white">
                    <span className="font-bold text-slate-900 block pb-1 border-b border-slate-100 uppercase text-[11px] tracking-wider text-slate-500">
                      Shipped To (Dispatch Destination)
                    </span>
                    <div className="mt-2 space-y-0.5">
                      <p className="font-bold text-sm text-slate-900">
                        {invoice.customer.name}
                      </p>
                      <p className="text-slate-600">
                        {invoice.customer.shippingAddress ||
                          invoice.customer.billingAddress}
                      </p>
                      <p className="text-slate-600">
                        {invoice.customer.city}, {invoice.customer.state} -{" "}
                        {invoice.customer.pincode}
                      </p>
                      <p className="text-slate-600">
                        <strong>State Code:</strong> {invoice.placeOfSupplyCode}
                      </p>
                      <div className="pt-1">
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                          Tax Nature: {isInterState ? "Inter-State (IGST)" : "Intra-State (CGST + SGST)"}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 4. Line Items Table */}
                <div className="border border-slate-200 rounded-lg overflow-hidden">
                  <table className="w-full text-left text-[11px]">
                    <thead className="bg-slate-900 text-white font-semibold">
                      <tr>
                        <th className="py-2 px-1.5 text-center w-7">#</th>
                        <th className="py-2 px-2">Item Description</th>
                        <th className="py-2 px-1.5 text-center">HSN</th>
                        <th className="py-2 px-1.5 text-center">Qty</th>
                        <th className="py-2 px-1.5 text-right">Rate</th>
                        <th className="py-2 px-1.5 text-right">Gross</th>
                        <th className="py-2 px-1.5 text-right">Disc.</th>
                        {!isInterState ? (
                          <>
                            <th className="py-2 px-1.5 text-right">CGST</th>
                            <th className="py-2 px-1.5 text-right">SGST</th>
                          </>
                        ) : (
                          <th className="py-2 px-1.5 text-right">IGST</th>
                        )}
                        <th className="py-2 px-2 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {invoice.items.map((item, idx) => {
                        const grossAmount = item.unitPrice * item.quantity;
                        const halfRate = item.taxRate / 2;
                        const cgstAmt = item.taxAmount / 2;
                        const sgstAmt = item.taxAmount - cgstAmt;
                        return (
                          <tr key={item.id} className="hover:bg-slate-50/50">
                            <td className="py-2 px-1.5 text-center text-slate-400 font-mono">
                              {idx + 1}
                            </td>
                            <td className="py-2 px-2">
                              <span className="font-bold text-slate-900 block">
                                {item.name}
                              </span>
                            </td>
                            <td className="py-2 px-1.5 text-center font-mono">
                              {item.hsnCode || "-"}
                            </td>
                            <td className="py-2 px-1.5 text-center font-semibold">
                              {item.quantity}
                            </td>
                            <td className="py-2 px-1.5 text-right font-mono">
                              {formatINR(item.unitPrice, false)}
                            </td>
                            <td className="py-2 px-1.5 text-right font-mono">
                              {formatINR(grossAmount, false)}
                            </td>
                            <td className="py-2 px-1.5 text-right font-mono text-slate-600">
                              {item.discountAmount > 0
                                ? formatINR(item.discountAmount, false)
                                : "-"}
                            </td>
                            {!isInterState ? (
                              <>
                                <td className="py-2 px-1.5 text-right font-mono">
                                  <div>{formatINR(cgstAmt)}</div>
                                  <div className="text-[10px] text-slate-500">
                                    ({halfRate}%)
                                  </div>
                                </td>
                                <td className="py-2 px-1.5 text-right font-mono">
                                  <div>{formatINR(sgstAmt)}</div>
                                  <div className="text-[10px] text-slate-500">
                                    ({halfRate}%)
                                  </div>
                                </td>
                              </>
                            ) : (
                              <td className="py-2 px-1.5 text-right font-mono">
                                <div>{formatINR(item.taxAmount)}</div>
                                <div className="text-[10px] text-slate-500">
                                  ({item.taxRate}%)
                                </div>
                              </td>
                            )}
                            <td className="py-2 px-2 text-right font-mono font-bold text-slate-900">
                              {formatINR(item.totalAmount)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* 5. HSN Summary & Calculation Breakdown */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {/* Left: HSN Summary Table */}
                  <div className="border border-slate-200 rounded-lg p-2.5 bg-slate-50/50">
                    <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block mb-1.5">
                      HSN / SAC Tax Summary
                    </span>
                    <table className="w-full text-left text-[11px]">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                          <th className="py-1">HSN</th>
                          <th className="py-1 text-right">Taxable</th>
                          {!isInterState && (
                            <>
                              <th className="py-1 text-right">CGST</th>
                              <th className="py-1 text-right">SGST</th>
                            </>
                          )}
                          {isInterState && <th className="py-1 text-right">IGST</th>}
                          <th className="py-1 text-right">Total Tax</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-mono">
                        {invoice.hsnBreakdown.map((hsn) => (
                          <tr key={hsn.hsnCode}>
                            <td className="py-1 font-bold">{hsn.hsnCode}</td>
                            <td className="py-1 text-right">
                              {formatINR(hsn.taxableValue)}
                            </td>
                            {!isInterState && (
                              <>
                                <td className="py-1 text-right">
                                  {formatINR(hsn.cgstAmount)} ({hsn.cgstRate}%)
                                </td>
                                <td className="py-1 text-right">
                                  {formatINR(hsn.sgstAmount)} ({hsn.sgstRate}%)
                                </td>
                              </>
                            )}
                            {isInterState && (
                              <td className="py-1 text-right">
                                {formatINR(hsn.igstAmount)} ({hsn.igstRate}%)
                              </td>
                            )}
                            <td className="py-1 text-right font-bold">
                              {formatINR(hsn.totalTax)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Right: Grand Financial Totals */}
                  <div className="border border-slate-200 rounded-lg p-3 bg-white space-y-1.5 text-xs">
                    <div className="flex justify-between text-slate-600">
                      <span>Gross Subtotal:</span>
                      <span className="font-mono">{formatINR(invoice.subtotal)}</span>
                    </div>

                    {invoice.itemDiscountTotal > 0 && (
                      <div className="flex justify-between text-emerald-600">
                        <span>Total Item Discounts:</span>
                        <span className="font-mono">
                          -{formatINR(invoice.itemDiscountTotal)}
                        </span>
                      </div>
                    )}

                    {invoice.billDiscountAmount > 0 && (
                      <div className="flex justify-between text-emerald-600">
                        <span>Bill-Level Discount:</span>
                        <span className="font-mono">
                          -{formatINR(invoice.billDiscountAmount)}
                        </span>
                      </div>
                    )}

                    <div className="flex justify-between text-slate-800 font-medium pt-1 border-t border-slate-100">
                      <span>Total Taxable Amount:</span>
                      <span className="font-mono">
                        {formatINR(invoice.taxableAmount)}
                      </span>
                    </div>

                    {!isInterState ? (
                      <>
                        <div className="flex justify-between text-slate-600">
                          <span>Central GST (CGST):</span>
                          <span className="font-mono">
                            +{formatINR(invoice.cgstTotal)}
                          </span>
                        </div>
                        <div className="flex justify-between text-slate-600">
                          <span>State GST (SGST):</span>
                          <span className="font-mono">
                            +{formatINR(invoice.sgstTotal)}
                          </span>
                        </div>
                      </>
                    ) : (
                      <div className="flex justify-between text-slate-600">
                        <span>Integrated GST (IGST):</span>
                        <span className="font-mono">
                          +{formatINR(invoice.igstTotal)}
                        </span>
                      </div>
                    )}

                    {invoice.roundOff !== 0 && (
                      <div className="flex justify-between text-slate-500">
                        <span>Round-off:</span>
                        <span className="font-mono">
                          {invoice.roundOff > 0 ? "+" : ""}
                          {formatINR(invoice.roundOff)}
                        </span>
                      </div>
                    )}

                    <div className="flex justify-between text-slate-900 font-black text-sm pt-2 border-t-2 border-slate-900">
                      <span>Grand Total:</span>
                      <span className="font-mono text-base">
                        {formatINR(invoice.grandTotal)}
                      </span>
                    </div>

                    <div className="flex justify-between text-emerald-700 font-semibold pt-1">
                      <span>Amount Paid:</span>
                      <span className="font-mono">
                        {formatINR(invoice.amountPaid)}
                      </span>
                    </div>

                    {invoice.balanceDue > 0 && (
                      <div className="flex justify-between text-red-600 font-bold">
                        <span>Balance Due:</span>
                        <span className="font-mono">
                          {formatINR(invoice.balanceDue)}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* 6. Amount in Words */}
                <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200 text-xs">
                  <span className="text-slate-500 font-medium block">
                    Amount Chargeable in Words:
                  </span>
                  <span className="font-bold text-slate-900 capitalize">
                    {amountWords}
                  </span>
                </div>

                {/* 7. Bank Details & Signature Section */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-200 text-xs">
                  <div>
                    <span className="font-bold text-slate-800 block mb-1">
                      Bank & Settlement Details:
                    </span>
                    <div className="text-slate-600 space-y-0.5 text-[11px]">
                      <p>Bank: {invoice.business.bankDetails?.bankName}</p>
                      <p>
                        A/C No:{" "}
                        <span className="font-mono font-bold">
                          {invoice.business.bankDetails?.accountNumber}
                        </span>
                      </p>
                      <p>
                        IFSC:{" "}
                        <span className="font-mono">
                          {invoice.business.bankDetails?.ifscCode}
                        </span>
                      </p>
                      <p>
                        UPI ID:{" "}
                        <span className="font-mono text-orange-600 font-semibold">
                          {invoice.business.bankDetails?.upiId}
                        </span>
                      </p>
                    </div>

                    <div className="mt-3 text-[10px] text-slate-500 space-y-0.5">
                      <p>• Goods once sold can be returned within 7 days with invoice.</p>
                      <p>• Subject to Mumbai jurisdiction only.</p>
                    </div>
                  </div>

                  <div className="flex flex-col justify-between items-end text-right">
                    <span className="font-bold text-slate-900 text-xs">
                      For {invoice.business.name}
                    </span>
                    <div className="h-14 flex items-end justify-center">
                      <div className="text-center">
                        <div className="w-32 border-b border-slate-400 mb-1" />
                        <span className="text-[11px] text-slate-500">
                          Authorized Signatory
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              /* FORMAT 2: 80MM POS THERMAL RECEIPT */
              <div className="space-y-3 text-slate-900 font-mono text-[11px] leading-relaxed">
                <div className="text-center border-b border-dashed border-slate-400 pb-2">
                  <h3 className="font-black text-sm uppercase">
                    {invoice.business.name}
                  </h3>
                  <p className="text-[10px] text-slate-600">
                    {invoice.business.address}
                  </p>
                  <p className="text-[10px] text-slate-600">
                    Tel: {invoice.business.phone}
                  </p>
                  <p className="text-[10px] font-bold">
                    GSTIN: {invoice.business.gstin}
                  </p>
                </div>

                <div className="border-b border-dashed border-slate-400 pb-2 text-[10px]">
                  <div className="flex justify-between">
                    <span>Invoice: {invoice.invoiceNumber}</span>
                    <span>{formatIndianDate(invoice.invoiceDate)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Cashier: {invoice.cashierName || "POS-01"}</span>
                    <span>POS Terminal 01</span>
                  </div>
                  <div>Cust: {invoice.customer.name}</div>
                  {invoice.customer.mobile && (
                    <div>Mob: {invoice.customer.mobile}</div>
                  )}
                </div>

                {/* Items */}
                <div className="border-b border-dashed border-slate-400 pb-2">
                  <div className="flex justify-between font-bold text-[10px] border-b border-slate-300 pb-1 mb-1">
                    <span>ITEM</span>
                    <span>QTY x RATE</span>
                    <span>TOTAL</span>
                  </div>
                  {invoice.items.map((it) => (
                    <div key={it.id} className="py-0.5">
                      <div className="font-bold truncate">{it.name}</div>
                      <div className="flex justify-between text-slate-600 text-[10px]">
                        <span>
                          {it.quantity} {it.unit} @ {formatINR(it.unitPrice, false)}
                        </span>
                        <span className="font-bold text-slate-900">
                          {formatINR(it.totalAmount)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Totals */}
                <div className="space-y-1 text-[10px] border-b border-dashed border-slate-400 pb-2">
                  <div className="flex justify-between">
                    <span>Subtotal:</span>
                    <span>{formatINR(invoice.subtotal)}</span>
                  </div>
                  {(invoice.totalDiscount ?? 0) > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <span>Discount:</span>
                      <span>-{formatINR(invoice.totalDiscount ?? 0)}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span>Taxable Value:</span>
                    <span>{formatINR(invoice.taxableAmount)}</span>
                  </div>
                  {!isInterState ? (
                    <>
                      <div className="flex justify-between">
                        <span>CGST:</span>
                        <span>{formatINR(invoice.cgstTotal)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>SGST:</span>
                        <span>{formatINR(invoice.sgstTotal)}</span>
                      </div>
                    </>
                  ) : (
                    <div className="flex justify-between">
                      <span>IGST:</span>
                      <span>{formatINR(invoice.igstTotal)}</span>
                    </div>
                  )}
                  {invoice.roundOff !== 0 && (
                    <div className="flex justify-between">
                      <span>Round Off:</span>
                      <span>{formatINR(invoice.roundOff)}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-black text-xs pt-1 border-t border-slate-800">
                    <span>NET TOTAL:</span>
                    <span>{formatINR(invoice.grandTotal)}</span>
                  </div>
                  <div className="flex justify-between font-bold">
                    <span>Tender / Paid:</span>
                    <span>{formatINR(invoice.amountPaid)}</span>
                  </div>
                  {invoice.balanceDue > 0 && (
                    <div className="flex justify-between font-bold text-red-600">
                      <span>Balance Due:</span>
                      <span>{formatINR(invoice.balanceDue)}</span>
                    </div>
                  )}
                </div>

                {/* Payments */}
                {invoice.payments.length > 0 && (
                  <div className="text-[10px] border-b border-dashed border-slate-400 pb-2">
                    <span className="font-bold block">Payment Tender:</span>
                    {invoice.payments.map((p) => (
                      <div key={p.id} className="flex justify-between text-slate-700">
                        <span>
                          {p.method}{" "}
                          {p.transactionReference ? `(${p.transactionReference})` : ""}
                        </span>
                        <span>{formatINR(p.amount)}</span>
                      </div>
                    ))}
                    {invoice.payments[0]?.changeReturned &&
                      invoice.payments[0].changeReturned > 0 && (
                        <div className="flex justify-between font-bold text-emerald-700">
                          <span>Change Returned:</span>
                          <span>{formatINR(invoice.payments[0].changeReturned)}</span>
                        </div>
                      )}
                  </div>
                )}

                {/* Barcode & Footer */}
                <div className="text-center pt-2 space-y-1">
                  <div className="font-bold tracking-widest text-xs">
                    * {invoice.invoiceNumber} *
                  </div>
                  <p className="text-[10px] text-slate-600">
                    Thank you for shopping at Retaillet!
                  </p>
                  <p className="text-[9px] text-slate-400">
                    Please visit again. www.retaillet.com
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
