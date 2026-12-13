import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import type { Invoice } from "@/types/billing-management";
import { formatIndianDate, numberToIndianWords } from "@/lib/gst";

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
  const isInterState =
    invoice.placeOfSupplyCode !== invoice.business.stateCode;

  // Header
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(15, 23, 42);
  doc.text(invoice.business.name || "Retaillet Store", 14, 18);

  doc.setFontSize(14);
  doc.setTextColor(79, 70, 229);
  doc.text("TAX INVOICE", pageWidth - 14, 18, { align: "right" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  const bizAddress = [
    invoice.business.address,
    invoice.business.city,
    invoice.business.state,
    invoice.business.pincode,
  ]
    .filter(Boolean)
    .join(", ");
  if (bizAddress) doc.text(bizAddress, 14, 24);
  doc.text(
    `GSTIN: ${invoice.business.gstin || "-"}  |  Phone: ${invoice.business.phone || "-"}`,
    14,
    29
  );

  // Invoice Metadata
  doc.setFont("helvetica", "bold");
  doc.setTextColor(15, 23, 42);
  doc.text(`Invoice #: ${invoice.invoiceNumber}`, pageWidth - 14, 24, {
    align: "right",
  });
  doc.setFont("helvetica", "normal");
  doc.text(
    `Date: ${formatIndianDate(invoice.invoiceDate)}`,
    pageWidth - 14,
    29,
    { align: "right" }
  );
  doc.text(`Status: ${invoice.status}`, pageWidth - 14, 34, {
    align: "right",
  });

  // Divider
  doc.setDrawColor(226, 232, 240);
  doc.line(14, 38, pageWidth - 14, 38);

  // Bill To
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text("Billed To:", 14, 44);
  doc.setFont("helvetica", "normal");
  doc.text(invoice.customer.name || "Walk-in Customer", 14, 49);
  const custAddr = [
    invoice.customer.billingAddress,
    invoice.customer.city,
    invoice.customer.state,
  ]
    .filter(Boolean)
    .join(", ");
  if (custAddr) doc.text(custAddr, 14, 54);
  if (invoice.customer.mobile || invoice.customer.gstin) {
    doc.text(
      `Phone: ${invoice.customer.mobile || "-"}  |  GSTIN: ${invoice.customer.gstin || "-"}`,
      14,
      custAddr ? 59 : 54
    );
  }

  // Line Items Table
  const head = isInterState
    ? [[
        "#",
        "Item",
        "HSN",
        "Qty",
        "Rate",
        "Gross",
        "Disc.",
        "IGST (Rate & Amt)",
        "Total",
      ]]
    : [[
        "#",
        "Item",
        "HSN",
        "Qty",
        "Rate",
        "Gross",
        "Disc.",
        "CGST",
        "SGST",
        "Total",
      ]];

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
        `${item.taxAmount.toFixed(2)} (${item.taxRate}%)`,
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
      `${cgstAmt.toFixed(2)} (${halfRate}%)`,
      `${sgstAmt.toFixed(2)} (${halfRate}%)`,
      item.totalAmount.toFixed(2),
    ];
  });

  autoTable(doc, {
    startY: 65,
    head,
    body,
    theme: "grid",
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontSize: 8,
      fontStyle: "bold",
    },
    styles: {
      fontSize: 8,
      cellPadding: 2.5,
    },
    columnStyles: {
      0: { halign: "center", cellWidth: 8 },
      2: { halign: "center", cellWidth: 16 },
      3: { halign: "center", cellWidth: 12 },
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
      ?.finalY || 120;

  // HSN Summary Table
  if (invoice.hsnBreakdown && invoice.hsnBreakdown.length > 0) {
    const hsnHead = isInterState
      ? [["HSN", "Taxable Value", "IGST", "Total Tax"]]
      : [["HSN", "Taxable Value", "CGST", "SGST", "Total Tax"]];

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
      startY: afterItemsY + 6,
      head: hsnHead,
      body: hsnBody,
      theme: "striped",
      headStyles: {
        fillColor: [79, 70, 229],
        textColor: [255, 255, 255],
        fontSize: 8,
      },
      styles: { fontSize: 8, cellPadding: 2 },
    });
  }

  const finalY =
    (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable
      ?.finalY || afterItemsY + 10;

  // Totals Block
  const rightX = pageWidth - 14;
  const labelX = rightX - 65;
  let y = finalY + 10;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(51, 65, 85);

  doc.text("Taxable Amount:", labelX, y);
  doc.text(fmtMoney(invoice.subtotal), rightX, y, { align: "right" });
  y += 5;

  if (!isInterState) {
    doc.text("CGST:", labelX, y);
    doc.text(fmtMoney(invoice.cgstTotal), rightX, y, { align: "right" });
    y += 5;
    doc.text("SGST:", labelX, y);
    doc.text(fmtMoney(invoice.sgstTotal), rightX, y, { align: "right" });
    y += 5;
  } else {
    doc.text("IGST:", labelX, y);
    doc.text(fmtMoney(invoice.igstTotal), rightX, y, { align: "right" });
    y += 5;
  }

  const totalDiscount =
    (invoice.itemDiscountTotal || 0) + (invoice.billDiscountAmount || 0);
  if (totalDiscount > 0) {
    doc.text("Discount:", labelX, y);
    doc.text(`- ${fmtMoney(totalDiscount)}`, rightX, y, {
      align: "right",
    });
    y += 5;
  }

  doc.setDrawColor(15, 23, 42);
  doc.line(labelX, y, rightX, y);
  y += 6;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text("Grand Total:", labelX, y);
  doc.text(fmtMoney(invoice.grandTotal), rightX, y, { align: "right" });

  // Amount in words
  doc.setFont("helvetica", "italic");
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(`Amount in Words: ${numberToIndianWords(invoice.grandTotal)}`, 14, y + 8);

  doc.save(`${invoice.invoiceNumber}_GST_Invoice.pdf`);
}
