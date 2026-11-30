/**
 * @fileoverview Supplier management, GST validation and AP summary utilities
 * @module lib/supplier-utils
 */

import {
  Supplier,
  PurchaseBill,
  SupplierPayablesSummary,
} from "@/types/supplier-management";

/**
 * Calculates current Accounts Payable procurement summary KPIs
 */
export function calculateSupplierPayablesSummary(
  suppliers: Supplier[] = [],
  bills: PurchaseBill[] = []
): SupplierPayablesSummary {
  const totalPayables = suppliers.reduce((sum, s) => sum + (s.pendingBalance || 0), 0);
  const lifetimePurchases = suppliers.reduce((sum, s) => sum + (s.totalPurchases || 0), 0);
  const activeSuppliersCount = suppliers.filter((s) => s.status === "Active").length;

  const now = new Date();
  const next7Days = new Date();
  next7Days.setDate(now.getDate() + 7);

  let overduePayables = 0;
  let dueIn7Days = 0;

  bills.forEach((bill) => {
    if (bill.balanceAmount > 0) {
      const dueDate = new Date(bill.dueDate);
      if (dueDate < now || bill.status === "Overdue") {
        overduePayables += bill.balanceAmount;
      } else if (dueDate <= next7Days) {
        dueIn7Days += bill.balanceAmount;
      }
    }
  });

  return {
    totalPayables,
    overduePayables,
    dueIn7Days,
    lifetimePurchases,
    activeSuppliersCount,
    totalSuppliersCount: suppliers.length,
  };
}

/**
 * Statutory GST state codes lookup for compliance verification
 */
export const GST_STATE_CODES: Record<string, string> = {
  "01": "Jammu & Kashmir",
  "02": "Himachal Pradesh",
  "03": "Punjab",
  "04": "Chandigarh",
  "05": "Uttarakhand",
  "06": "Haryana",
  "07": "Delhi",
  "08": "Rajasthan",
  "09": "Uttar Pradesh",
  "10": "Bihar",
  "11": "Sikkim",
  "12": "Arunachal Pradesh",
  "13": "Nagaland",
  "14": "Manipur",
  "15": "Mizoram",
  "16": "Tripura",
  "17": "Meghalaya",
  "18": "Assam",
  "19": "West Bengal",
  "20": "Jharkhand",
  "21": "Odisha",
  "22": "Chhattisgarh",
  "23": "Madhya Pradesh",
  "24": "Gujarat",
  "26": "Dadra & Nagar Haveli",
  "27": "Maharashtra",
  "29": "Karnataka",
  "30": "Goa",
  "32": "Kerala",
  "33": "Tamil Nadu",
  "34": "Puducherry",
  "36": "Telangana",
  "37": "Andhra Pradesh",
};

/**
 * Validates 15-character Indian statutory Goods & Services Tax Identification Number (GSTIN)
 */
export function validateGSTIN(gstin: string): {
  isValid: boolean;
  stateName?: string;
  errorMessage?: string;
} {
  const sanitized = gstin.trim().toUpperCase();

  if (!sanitized) {
    return { isValid: false, errorMessage: "GSTIN is required." };
  }

  if (sanitized.length !== 15) {
    return {
      isValid: false,
      errorMessage: `GSTIN must be exactly 15 characters (currently ${sanitized.length}).`,
    };
  }

  const gstinRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
  if (!gstinRegex.test(sanitized)) {
    return {
      isValid: false,
      errorMessage:
        "Invalid statutory GSTIN structure. Must match: 2-digit state code + 10-char PAN + 1 entity char + 'Z' + 1 check digit.",
    };
  }

  const stateCode = sanitized.substring(0, 2);
  const stateName = GST_STATE_CODES[stateCode];

  return {
    isValid: true,
    stateName: stateName || "Unknown State",
  };
}
