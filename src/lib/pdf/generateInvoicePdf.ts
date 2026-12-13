import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import type { Invoice } from "@/types/billing-management";
import type { ReturnRecord } from "@/lib/services/returnService";
import {
  DEFAULT_BUSINESS_PROFILE,
  formatIndianDate,
  numberToIndianWords,
} from "@/lib/gst";

function fmtMoney(n: number): string {
  return `Rs. ${(Number(n) || 0).toFixed(2)}`;
}

export function generateInvoicePdf(invoice: Invoice): void {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 12;
  const contentWidth = pageWidth - margin * 2;
  const isInterState =
    invoice.placeOfSupplyCode !== invoice.business.stateCode;

  // Outer Header Border Box (SleekBill style)
  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.3);
  doc.rect(margin, 12, contentWidth, 30);
  doc.line(margin + contentWidth * 0.58, 12, margin + contentWidth * 0.58, 42);

  // Left: Seller Info
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(15, 23, 42);
  doc.text(invoice.business.name || "Retaillet Store", margin + 3, 18);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  const bizAddress = [
    invoice.business.address,
    invoice.business.city,
    invoice.business.state,
    invoice.business.pincode,
  ]
    .filter(Boolean)
    .join(", ");
  if (bizAddress) doc.text(bizAddress, margin + 3, 23, { maxWidth: contentWidth * 0.54 });
  doc.text(`GSTIN: ${invoice.business.gstin || "-"}`, margin + 3, 32);
  doc.text(
    `Phone: ${invoice.business.phone || "-"}  |  State: ${invoice.business.state || "-"} (${invoice.business.stateCode || "-"})`,
    margin + 3,
    37
  );

  // Right: TAX INVOICE + Meta
  const metaX = margin + contentWidth * 0.58 + 3;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(37, 99, 235);
  doc.text("TAX INVOICE", pageWidth - margin - 3, 18, { align: "right" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`Invoice No: ${invoice.invoiceNumber}`, metaX, 25);
  doc.text(`Date: ${formatIndianDate(invoice.invoiceDate)}`, metaX, 30);
  doc.text(`Status: ${invoice.status}`, metaX, 35);
  doc.text(
    `Supply: ${isInterState ? "Inter-State (IGST)" : "Intra-State (CGST+SGST)"}`,
    metaX,
    40
  );

  // Billed To / Customer Box
  doc.rect(margin, 44, contentWidth, 20);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text("Billed To:", margin + 3, 49);
  doc.setFont("helvetica", "normal");
  doc.text(invoice.customer.name || "Walk-in Customer", margin + 3, 54);
  const custAddr = [
    invoice.customer.billingAddress,
    invoice.customer.city,
    invoice.customer.state,
  ]
    .filter(Boolean)
    .join(", ");
  if (custAddr) doc.text(custAddr, margin + 3, 58.5, { maxWidth: contentWidth * 0.55 });
  doc.text(
    `Phone: ${invoice.customer.mobile || "-"}  |  GSTIN: ${invoice.customer.gstin || "-"}`,
    pageWidth - margin - 3,
    54,
    { align: "right" }
  );

  // Line Items Table
  const head = isInterState
    ? [["#", "Item Description", "HSN", "Qty", "Rate", "Gross", "Disc.", "IGST", "Total"]]
    : [["#", "Item Description", "HSN", "Qty", "Rate", "Gross", "Disc.", "CGST", "SGST", "Total"]];

  const body = invoice.items.map((item, idx) => {
    const gross = item.unitPrice * item.quantity;
    const halfRate = item.taxRate / 2;
    const cgstAmt = item.taxAmount / 2;
    const sgstAmt = item.taxAmount - cgstAmt;

    if (isInterState) {
      return [
        String(idx + 1),
        item.name,
        item.hsnCode || "-",
        String(item.quantity),
        item.unitPrice.toFixed(2),
        gross.toFixed(2),
        item.discountAmount > 0 ? item.discountAmount.toFixed(2) : "-",
        `${item.taxAmount.toFixed(2)}\n(${item.taxRate}%)`,
        item.totalAmount.toFixed(2),
      ];
    }

    return [
      String(idx + 1),
      item.name,
      item.hsnCode || "-",
      String(item.quantity),
      item.unitPrice.toFixed(2),
      gross.toFixed(2),
      item.discountAmount > 0 ? item.discountAmount.toFixed(2) : "-",
      `${cgstAmt.toFixed(2)}\n(${halfRate}%)`,
      `${sgstAmt.toFixed(2)}\n(${halfRate}%)`,
      item.totalAmount.toFixed(2),
    ];
  });

  autoTable(doc, {
    startY: 66,
    margin: { left: margin, right: margin },
    head,
    body,
    theme: "grid",
    headStyles: {
      fillColor: [30, 58, 138],
      textColor: [255, 255, 255],
      fontSize: 7.5,
      fontStyle: "bold",
    },
    styles: {
      fontSize: 7.5,
      cellPadding: 2,
      lineColor: [203, 213, 225],
      lineWidth: 0.2,
    },
    columnStyles: {
      0: { halign: "center", cellWidth: 7 },
      2: { halign: "center", cellWidth: 14 },
      3: { halign: "center", cellWidth: 10 },
      4: { halign: "right" },
      5: { halign: "right" },
      6: { halign: "right" },
      7: { halign: "right" },
      8: { halign: "right" },
      ...(isInterState ? {} : { 9: { halign: "right", fontStyle: "bold" } }),
    },
  });

  const afterItemsY =
    (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable
      ?.finalY || 130;

  // HSN Summary Table
  if (invoice.hsnBreakdown && invoice.hsnBreakdown.length > 0) {
    const hsnHead = isInterState
      ? [["HSN / SAC", "Taxable Value", "IGST", "Total Tax"]]
      : [["HSN / SAC", "Taxable Value", "CGST", "SGST", "Total Tax"]];

    const hsnBody = invoice.hsnBreakdown.map((h) =>
      isInterState
        ? [
            h.hsnCode || "-",
            fmtMoney(h.taxableValue),
            `${fmtMoney(h.igstAmount)} (${h.igstRate}%)`,
            fmtMoney(h.totalTax),
          ]
        : [
            h.hsnCode || "-",
            fmtMoney(h.taxableValue),
            `${fmtMoney(h.cgstAmount)} (${h.cgstRate}%)`,
            `${fmtMoney(h.sgstAmount)} (${h.sgstRate}%)`,
            fmtMoney(h.totalTax),
          ]
    );

    autoTable(doc, {
      startY: afterItemsY + 4,
      margin: { left: margin, right: margin },
      head: hsnHead,
      body: hsnBody,
      theme: "grid",
      headStyles: {
        fillColor: [241, 245, 249],
        textColor: [15, 23, 42],
        fontSize: 7.5,
        fontStyle: "bold",
      },
      styles: { fontSize: 7.5, cellPadding: 2, lineColor: [203, 213, 225] },
    });
  }

  const finalY =
    (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable
      ?.finalY || afterItemsY + 10;

  // Bottom 2-Column Summary Box (SleekBill style)
  const boxTop = finalY + 5;
  const boxHeight = 42;
  doc.setDrawColor(148, 163, 184);
  doc.rect(margin, boxTop, contentWidth, boxHeight);
  doc.line(margin + contentWidth * 0.55, boxTop, margin + contentWidth * 0.55, boxTop + boxHeight);

  // Left: Amount in Words & Terms
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);
  doc.text("Total Amount (in words):", margin + 3, boxTop + 6);
  doc.setFont("helvetica", "normal");
  doc.text(numberToIndianWords(invoice.grandTotal), margin + 3, boxTop + 11, {
    maxWidth: contentWidth * 0.5,
  });

  doc.setFont("helvetica", "bold");
  doc.text("Terms & Conditions:", margin + 3, boxTop + 23);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.text("1. Goods once sold will be returned as per store policy.", margin + 3, boxTop + 28);
  doc.text("2. Subject to local jurisdiction.", margin + 3, boxTop + 32);

  // Right: Totals Breakdown
  const rightEdge = pageWidth - margin - 3;
  const lblX = margin + contentWidth * 0.55 + 3;
  let y = boxTop + 6;

  doc.setFontSize(8.5);
  doc.setTextColor(51, 65, 85);
  doc.text("Taxable Amount:", lblX, y);
  doc.text(fmtMoney(invoice.subtotal), rightEdge, y, { align: "right" });
  y += 5;

  if (!isInterState) {
    doc.text("CGST:", lblX, y);
    doc.text(fmtMoney(invoice.cgstTotal), rightEdge, y, { align: "right" });
    y += 5;
    doc.text("SGST:", lblX, y);
    doc.text(fmtMoney(invoice.sgstTotal), rightEdge, y, { align: "right" });
    y += 5;
  } else {
    doc.text("IGST:", lblX, y);
    doc.text(fmtMoney(invoice.igstTotal), rightEdge, y, { align: "right" });
    y += 5;
  }

  const totalDiscount =
    (invoice.itemDiscountTotal || 0) + (invoice.billDiscountAmount || 0);
  if (totalDiscount > 0) {
    doc.text("Discount:", lblX, y);
    doc.text(`- ${fmtMoney(totalDiscount)}`, rightEdge, y, { align: "right" });
    y += 5;
  }

  doc.setFillColor(239, 246, 255);
  doc.rect(margin + contentWidth * 0.55, boxTop + 24, contentWidth * 0.45, 8, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(30, 58, 138);
  doc.text("Grand Total:", lblX, boxTop + 29.5);
  doc.text(fmtMoney(invoice.grandTotal), rightEdge, boxTop + 29.5, { align: "right" });

  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(`For ${invoice.business.name || "Retaillet Store"} — Authorized Signatory`, rightEdge, boxTop + 39, {
    align: "right",
  });

  doc.save(`${invoice.invoiceNumber}_GST_Invoice.pdf`);
}

export function generateReturnBillPdf(ret: ReturnRecord): void {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 12;
  const contentWidth = pageWidth - margin * 2;
  const isPurchaseReturn = ret.returnType === "PURCHASE_RETURN";
  const title = isPurchaseReturn
    ? "DEBIT NOTE (SUPPLIER RETURN)"
    : "CREDIT NOTE (SALES RETURN)";

  // Header Box
  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.3);
  doc.rect(margin, 12, contentWidth, 28);
  doc.line(margin + contentWidth * 0.55, 12, margin + contentWidth * 0.55, 40);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text(DEFAULT_BUSINESS_PROFILE.name, margin + 3, 18);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text(`GSTIN: ${DEFAULT_BUSINESS_PROFILE.gstin}`, margin + 3, 24);
  doc.text(`Phone: ${DEFAULT_BUSINESS_PROFILE.phone}`, margin + 3, 29);

  const metaX = margin + contentWidth * 0.55 + 3;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.setTextColor(isPurchaseReturn ? 180 : 37, isPurchaseReturn ? 83 : 99, isPurchaseReturn ? 9 : 235);
  doc.text(title, pageWidth - margin - 3, 18, { align: "right" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`Return No: ${ret.returnNumber}`, metaX, 25);
  doc.text(`Date: ${ret.returnDate}`, metaX, 30);
  doc.text(`Ref Invoice: ${ret.referenceInvoiceNumber}`, metaX, 35);

  // Party & Explanation Box
  doc.rect(margin, 42, contentWidth, 22);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.text(isPurchaseReturn ? "Returned To Supplier:" : "Customer:", margin + 3, 47);
  doc.setFont("helvetica", "normal");
  doc.text(ret.partyName || "-", margin + 3, 52);

  doc.setFont("helvetica", "bold");
  doc.text("Return / Defect Explanation:", margin + 3, 57);
  doc.setFont("helvetica", "normal");
  doc.text(ret.explanation || "-", margin + 45, 57, { maxWidth: contentWidth - 48 });

  // Line Items Table
  const head = [["#", "Item Description", "HSN", "Qty", "Rate", "Gross", "CGST", "SGST", "Total"]];
  const body = ret.items.map((it, idx) => {
    const gross = it.unitPrice * it.quantity;
    const taxAmt = (gross * (it.gstRate || 0)) / 100;
    const halfRate = (it.gstRate || 0) / 2;
    const cgst = taxAmt / 2;
    const sgst = taxAmt - cgst;
    return [
      String(idx + 1),
      it.productName,
      it.hsnCode || "-",
      String(it.quantity),
      it.unitPrice.toFixed(2),
      gross.toFixed(2),
      `${cgst.toFixed(2)} (${halfRate}%)`,
      `${sgst.toFixed(2)} (${halfRate}%)`,
      (gross + taxAmt).toFixed(2),
    ];
  });

  autoTable(doc, {
    startY: 66,
    margin: { left: margin, right: margin },
    head,
    body,
    theme: "grid",
    headStyles: {
      fillColor: isPurchaseReturn ? [180, 83, 9] : [30, 58, 138],
      textColor: [255, 255, 255],
      fontSize: 7.5,
      fontStyle: "bold",
    },
    styles: { fontSize: 7.5, cellPadding: 2, lineColor: [203, 213, 225] },
    columnStyles: {
      0: { halign: "center", cellWidth: 7 },
      2: { halign: "center", cellWidth: 14 },
      3: { halign: "center", cellWidth: 10 },
      4: { halign: "right" },
      5: { halign: "right" },
      6: { halign: "right" },
      7: { halign: "right" },
      8: { halign: "right", fontStyle: "bold" },
    },
  });

  const afterY =
    (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable
      ?.finalY || 130;

  const rightX = pageWidth - margin;
  const labelX = rightX - 65;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text("Taxable Return Value:", labelX, afterY + 8);
  doc.text(fmtMoney(ret.subtotal), rightX, afterY + 8, { align: "right" });
  doc.text("Total GST Reversed:", labelX, afterY + 13);
  doc.text(fmtMoney(ret.gstTotal), rightX, afterY + 13, { align: "right" });
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.text("Total Return Bill:", labelX, afterY + 20);
  doc.text(fmtMoney(ret.grandTotal), rightX, afterY + 20, { align: "right" });

  doc.setFont("helvetica", "italic");
  doc.setFontSize(8);
  doc.text(`Amount in Words: ${numberToIndianWords(ret.grandTotal)}`, margin, afterY + 28);

  doc.save(`${ret.returnNumber}_Return_Bill.pdf`);
}
