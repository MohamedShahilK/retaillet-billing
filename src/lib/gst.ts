/**
 * @fileoverview Statutory GST Engine, Tax Splits, HSN Aggregation & Currency Utilities
 * @module lib/gst
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI Standards v1.2.0 (STANDARDS.md)
 * - Pure, deterministic calculations for Indian Goods and Services Tax (GST)
 * - Automatic detection of Intra-State (CGST + SGST) vs Inter-State (IGST) sales
 * - HSN/SAC summary aggregation and Indian currency number-to-words converter
 *
 * @author Senior Development Team
 */

import {
  BusinessProfile,
  CustomerSummary,
  DiscountType,
  GSTBreakdownItem,
  GSTCalculationResult,
  GSTRate,
  IndianState,
  InvoiceItem,
} from "@/types/billing-management";

/**
 * Standard Indian State Code Directory for GST Compliance
 */
export const INDIAN_STATES: IndianState[] = [
  { code: "01", name: "Jammu and Kashmir" },
  { code: "02", name: "Himachal Pradesh" },
  { code: "03", name: "Punjab" },
  { code: "04", name: "Chandigarh" },
  { code: "05", name: "Uttarakhand" },
  { code: "06", name: "Haryana" },
  { code: "07", name: "Delhi" },
  { code: "08", name: "Rajasthan" },
  { code: "09", name: "Uttar Pradesh" },
  { code: "10", name: "Bihar" },
  { code: "11", name: "Sikkim" },
  { code: "12", name: "Arunachal Pradesh" },
  { code: "13", name: "Nagaland" },
  { code: "14", name: "Manipur" },
  { code: "15", name: "Mizoram" },
  { code: "16", name: "Tripura" },
  { code: "17", name: "Meghalaya" },
  { code: "18", name: "Assam" },
  { code: "19", name: "West Bengal" },
  { code: "20", name: "Jharkhand" },
  { code: "21", name: "Odisha" },
  { code: "22", name: "Chhattisgarh" },
  { code: "23", name: "Madhya Pradesh" },
  { code: "24", name: "Gujarat" },
  { code: "26", name: "Dadra and Nagar Haveli and Daman and Diu" },
  { code: "27", name: "Maharashtra" },
  { code: "29", name: "Karnataka" },
  { code: "30", name: "Goa" },
  { code: "31", name: "Lakshadweep" },
  { code: "32", name: "Kerala" },
  { code: "33", name: "Tamil Nadu" },
  { code: "34", name: "Puducherry" },
  { code: "35", name: "Andaman and Nicobar Islands" },
  { code: "36", name: "Telangana" },
  { code: "37", name: "Andhra Pradesh" },
  { code: "38", name: "Ladakh" },
];

/**
 * Default Business Profile (configurable per store)
 */
export const DEFAULT_BUSINESS_PROFILE: BusinessProfile = {
  name: "Retaillet Enterprise Superstore Pvt. Ltd.",
  tradeName: "Retaillet Fresh & Tech Mega Hub",
  address: "G-12, Tech Boulevard, Central Business District, Bandra-Kurla Complex",
  city: "Mumbai",
  pincode: "400051",
  state: "Maharashtra",
  stateCode: "27",
  gstin: "27AABCR8934L1Z7",
  pan: "AABCR8934L",
  phone: "+91 22 4589 8800",
  email: "billing@retaillet.com",
  fssaiNumber: "11523018000492",
  bankDetails: {
    bankName: "HDFC Bank Ltd.",
    accountNumber: "50200084729112",
    ifscCode: "HDFC0000060",
    branch: "BKC Commercial Branch, Mumbai",
    upiId: "retaillet.pos@hdfcbank",
  },
};

/**
 * Default Walk-in Customer for rapid counter checkout
 */
export const DEFAULT_WALK_IN_CUSTOMER: CustomerSummary = {
  id: "walk-in-customer",
  name: "Walk-in Customer",
  mobile: "9999999999",
  billingAddress: "Over The Counter, Store Outlet",
  city: "Mumbai",
  state: "Maharashtra",
  stateCode: "27",
  pincode: "400051",
  creditBalance: 0,
  isWalkIn: true,
};

/**
 * Rounds a floating point number strictly to 2 decimal places with EPSILON protection
 */
export function roundToTwo(num: number): number {
  return Math.round((num + Number.EPSILON) * 100) / 100;
}

/**
 * Calculates item discount value based on flat amount or percentage
 */
export function calculateItemDiscount(
  unitPrice: number,
  quantity: number,
  discountType: DiscountType,
  discountValue: number
): number {
  const gross = unitPrice * quantity;
  if (discountType === "percentage") {
    const cappedPercent = Math.min(Math.max(discountValue, 0), 100);
    return roundToTwo((gross * cappedPercent) / 100);
  }
  return roundToTwo(Math.min(Math.max(discountValue, 0), gross));
}

/**
 * Computes individual item statutory taxes according to state residency
 */
export function calculateItemTaxes(
  taxableAmount: number,
  taxRate: GSTRate,
  isInterState: boolean
): {
  cgstRate: number;
  cgstAmount: number;
  sgstRate: number;
  sgstAmount: number;
  igstRate: number;
  igstAmount: number;
  taxAmount: number;
  totalAmount: number;
} {
  const safeTaxable = Math.max(0, taxableAmount);

  if (isInterState) {
    // Inter-State Sale: 100% IGST
    const igstRate = taxRate;
    const igstAmount = roundToTwo((safeTaxable * igstRate) / 100);
    return {
      cgstRate: 0,
      cgstAmount: 0,
      sgstRate: 0,
      sgstAmount: 0,
      igstRate,
      igstAmount,
      taxAmount: igstAmount,
      totalAmount: roundToTwo(safeTaxable + igstAmount),
    };
  }

  // Intra-State Sale: 50% CGST + 50% SGST
  const halfRate = taxRate / 2;
  const cgstAmount = roundToTwo((safeTaxable * halfRate) / 100);
  const sgstAmount = roundToTwo((safeTaxable * halfRate) / 100);
  const taxAmount = roundToTwo(cgstAmount + sgstAmount);

  return {
    cgstRate: halfRate,
    cgstAmount,
    sgstRate: halfRate,
    sgstAmount,
    igstRate: 0,
    igstAmount: 0,
    taxAmount,
    totalAmount: roundToTwo(safeTaxable + taxAmount),
  };
}

/**
 * Recalculates full invoice tax, discount, round-off, and HSN aggregate table
 */
export function computeInvoiceGST(
  items: InvoiceItem[],
  businessStateCode: string = "27",
  placeOfSupplyCode: string = "27",
  placeOfSupplyName: string = "Maharashtra",
  billDiscountType: DiscountType = "percentage",
  billDiscountValue: number = 0
): GSTCalculationResult {
  const isInterState = businessStateCode !== placeOfSupplyCode;

  // 1. Calculate item-level discounts and gross subtotal
  let grossSubtotal = 0;
  let totalItemDiscount = 0;

  items.forEach((item) => {
    grossSubtotal += item.unitPrice * item.quantity;
    totalItemDiscount += item.discountAmount;
  });

  grossSubtotal = roundToTwo(grossSubtotal);
  totalItemDiscount = roundToTwo(totalItemDiscount);

  const netAfterItemDiscount = Math.max(0, grossSubtotal - totalItemDiscount);

  // 2. Bill-level discount calculation
  let billDiscountAmount = 0;
  if (billDiscountType === "percentage") {
    const cappedPercent = Math.min(Math.max(billDiscountValue, 0), 100);
    billDiscountAmount = roundToTwo((netAfterItemDiscount * cappedPercent) / 100);
  } else {
    billDiscountAmount = roundToTwo(Math.min(Math.max(billDiscountValue, 0), netAfterItemDiscount));
  }

  const totalDiscount = roundToTwo(totalItemDiscount + billDiscountAmount);

  // 3. Apportion bill discount proportionally to line items to get true taxable values
  const taxableSubtotal = Math.max(0, netAfterItemDiscount - billDiscountAmount);

  // 4. HSN Breakdown Map
  const hsnMap = new Map<
    string,
    {
      hsnCode: string;
      taxableValue: number;
      taxRate: GSTRate;
      cgstRate: number;
      cgstAmount: number;
      sgstRate: number;
      sgstAmount: number;
      igstRate: number;
      igstAmount: number;
      totalTax: number;
    }
  >();

  let totalCGST = 0;
  let totalSGST = 0;
  let totalIGST = 0;

  items.forEach((item) => {
    // Item taxable proportion
    const itemPreDiscountNet = Math.max(0, item.unitPrice * item.quantity - item.discountAmount);
    const itemApportionedBillDiscount =
      netAfterItemDiscount > 0
        ? roundToTwo((itemPreDiscountNet / netAfterItemDiscount) * billDiscountAmount)
        : 0;
    const itemEffectiveTaxable = Math.max(0, itemPreDiscountNet - itemApportionedBillDiscount);

    const taxes = calculateItemTaxes(itemEffectiveTaxable, item.taxRate, isInterState);

    totalCGST += taxes.cgstAmount;
    totalSGST += taxes.sgstAmount;
    totalIGST += taxes.igstAmount;

    // Aggregate into HSN map
    const key = `${item.hsnCode}-${item.taxRate}`;
    const existing = hsnMap.get(key);
    if (existing) {
      existing.taxableValue = roundToTwo(existing.taxableValue + itemEffectiveTaxable);
      existing.cgstAmount = roundToTwo(existing.cgstAmount + taxes.cgstAmount);
      existing.sgstAmount = roundToTwo(existing.sgstAmount + taxes.sgstAmount);
      existing.igstAmount = roundToTwo(existing.igstAmount + taxes.igstAmount);
      existing.totalTax = roundToTwo(existing.totalTax + taxes.taxAmount);
    } else {
      hsnMap.set(key, {
        hsnCode: item.hsnCode || "N/A",
        taxableValue: itemEffectiveTaxable,
        taxRate: item.taxRate,
        cgstRate: taxes.cgstRate,
        cgstAmount: taxes.cgstAmount,
        sgstRate: taxes.sgstRate,
        sgstAmount: taxes.sgstAmount,
        igstRate: taxes.igstRate,
        igstAmount: taxes.igstAmount,
        totalTax: taxes.taxAmount,
      });
    }
  });

  totalCGST = roundToTwo(totalCGST);
  totalSGST = roundToTwo(totalSGST);
  totalIGST = roundToTwo(totalIGST);
  const totalTax = roundToTwo(totalCGST + totalSGST + totalIGST);

  // 5. Grand Total and Round-off
  const rawGrandTotal = taxableSubtotal + totalTax;
  const roundedGrandTotal = Math.round(rawGrandTotal);
  const roundOff = roundToTwo(roundedGrandTotal - rawGrandTotal);

  const hsnSummary: GSTBreakdownItem[] = Array.from(hsnMap.values()).map((row) => ({
    hsnCode: row.hsnCode,
    taxableValue: row.taxableValue,
    cgstRate: row.cgstRate,
    cgstAmount: row.cgstAmount,
    sgstRate: row.sgstRate,
    sgstAmount: row.sgstAmount,
    igstRate: row.igstRate,
    igstAmount: row.igstAmount,
    totalTax: row.totalTax,
  }));

  return {
    isInterState,
    businessStateCode,
    placeOfSupply: placeOfSupplyName,
    placeOfSupplyCode,
    subtotal: grossSubtotal,
    totalItemDiscount,
    billDiscountType,
    billDiscountValue,
    billDiscountAmount,
    totalDiscount,
    taxableAmount: roundToTwo(taxableSubtotal),
    totalCGST,
    totalSGST,
    totalIGST,
    totalTax,
    roundOff,
    grandTotal: roundedGrandTotal,
    hsnSummary,
  };
}

/**
 * Formats a numeric value into the Indian Rupee representation (e.g. ₹1,48,250.00)
 */
export function formatINR(amount: number, includeDecimals: boolean = true): string {
  const safeAmount = isNaN(amount) ? 0 : amount;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: includeDecimals ? 2 : 0,
    maximumFractionDigits: includeDecimals ? 2 : 0,
  }).format(safeAmount);
}

/**
 * Formats standard date string to Indian format DD/MM/YYYY
 */
export function formatIndianDate(dateString: string): string {
  if (!dateString) return "";
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return dateString;
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
}

/**
 * Converts a positive number under 100 into English words
 */
function convertTwoDigits(num: number): string {
  const ones = [
    "",
    "One",
    "Two",
    "Three",
    "Four",
    "Five",
    "Six",
    "Seven",
    "Eight",
    "Nine",
    "Ten",
    "Eleven",
    "Twelve",
    "Thirteen",
    "Fourteen",
    "Fifteen",
    "Sixteen",
    "Seventeen",
    "Eighteen",
    "Nineteen",
  ];
  const tens = [
    "",
    "",
    "Twenty",
    "Thirty",
    "Forty",
    "Fifty",
    "Sixty",
    "Seventy",
    "Eighty",
    "Ninety",
  ];

  if (num < 20) return ones[num];
  const t = Math.floor(num / 10);
  const o = num % 10;
  return o > 0 ? `${tens[t]} ${ones[o]}` : tens[t];
}

/**
 * Converts any non-negative integer into Indian English Words (Crores, Lakhs, Thousands, Hundreds)
 */
function integerToIndianWords(num: number): string {
  if (num === 0) return "Zero";

  const crore = Math.floor(num / 10000000);
  let remainder = num % 10000000;

  const lakh = Math.floor(remainder / 100000);
  remainder = remainder % 100000;

  const thousand = Math.floor(remainder / 1000);
  remainder = remainder % 1000;

  const hundred = Math.floor(remainder / 100);
  remainder = remainder % 100;

  const parts: string[] = [];

  if (crore > 0) {
    parts.push(`${integerToIndianWords(crore)} Crore`);
  }
  if (lakh > 0) {
    parts.push(`${convertTwoDigits(lakh)} Lakh`);
  }
  if (thousand > 0) {
    parts.push(`${convertTwoDigits(thousand)} Thousand`);
  }
  if (hundred > 0) {
    parts.push(`${convertTwoDigits(hundred)} Hundred`);
  }
  if (remainder > 0) {
    parts.push(convertTwoDigits(remainder));
  }

  return parts.join(" ");
}

/**
 * Converts currency figure to standard Indian words format (Rupees ... and ... Paise Only)
 * Example: 154820.50 -> "Rupees One Lakh Fifty Four Thousand Eight Hundred Twenty and Fifty Paise Only"
 */
export function numberToIndianWords(amount: number): string {
  if (isNaN(amount) || amount === 0) {
    return "Rupees Zero Only";
  }

  const absolute = Math.abs(amount);
  const rupees = Math.floor(absolute);
  const paise = Math.round((absolute - rupees) * 100);

  const rupeesWord = integerToIndianWords(rupees);
  let result = `Rupees ${rupeesWord}`;

  if (paise > 0) {
    const paiseWord = convertTwoDigits(paise);
    result += ` and ${paiseWord} Paise`;
  }

  return `${result} Only`;
}

/**
 * Generates an auto-incrementing invoice number formatted as INV-YYYY-XXXX
 */
export function generateInvoiceNumber(sequenceIndex: number): string {
  const year = new Date().getFullYear();
  const sequencePadded = String(sequenceIndex).padStart(4, "0");
  return `INV-${year}-${sequencePadded}`;
}
