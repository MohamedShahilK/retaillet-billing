/**
 * @fileoverview Strict Domain Types & Interfaces for Retaillet Billing & Invoice Management
 * @module types/billing-management
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI & Engineering Standards v1.2.0 (STANDARDS.md)
 * - Comprehensive models for Indian Statutory GST, Intra vs Inter-State taxation,
 *   HSN code aggregations, multi-item cart management, and tender reconciliation.
 *
 * @author Senior Development Team
 */

/**
 * Supported GST tax rates in percentage
 */
export type GSTRate = 0 | 5 | 12 | 18 | 28;

/**
 * Standard Indian State Code mapping interface
 */
export interface IndianState {
  code: string; // e.g., "27"
  name: string; // e.g., "Maharashtra"
}

/**
 * Company / Store Business Profile for GST Invoicing
 */
export interface BusinessProfile {
  name: string;
  tradeName?: string;
  address: string;
  city: string;
  pincode: string;
  state: string;
  stateCode: string;
  gstin: string;
  pan: string;
  phone: string;
  email: string;
  fssaiNumber?: string;
  bankDetails?: {
    bankName: string;
    accountNumber: string;
    ifscCode: string;
    branch: string;
    upiId: string;
  };
}

/**
 * Customer profile summary with GSTIN and credit ledger
 */
export interface CustomerSummary {
  id: string;
  name: string;
  mobile: string;
  email?: string;
  gstin?: string;
  pan?: string;
  billingAddress: string;
  shippingAddress?: string;
  city: string;
  state: string;
  stateCode: string;
  pincode: string;
  creditBalance: number;
  isWalkIn?: boolean;
}

/**
 * Catalog product item representation for billing terminal lookup
 */
export interface BillingProduct {
  id: string;
  name: string;
  sku: string;
  barcode: string;
  hsnCode: string;
  category: string;
  unit: string;
  costPrice?: number;
  sellingPrice: number;
  mrp: number;
  taxRate: GSTRate;
  stock: number;
  lowStockThreshold?: number;
  imageUrl?: string;
  isAvailable?: boolean;
}

/**
 * Discount type specification
 */
export type DiscountType = "percentage" | "flat";

/**
 * Single line item in an active invoice/cart
 */
export interface InvoiceItem {
  id: string;
  productId: string;
  name: string;
  sku: string;
  barcode?: string;
  hsnCode: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  mrp: number;
  discountType: DiscountType;
  discountValue: number;
  discountAmount: number;
  taxableAmount: number;
  taxRate: GSTRate;
  cgstRate: number;
  cgstAmount: number;
  sgstRate: number;
  sgstAmount: number;
  igstRate: number;
  igstAmount: number;
  taxAmount: number;
  totalAmount: number;
  availableStock: number;
  notes?: string;
}

/**
 * Aggregated HSN-wise GST Breakdown Table Row
 */
export interface GSTBreakdownItem {
  hsnCode: string;
  taxableValue: number;
  cgstRate: number;
  cgstAmount: number;
  sgstRate: number;
  sgstAmount: number;
  igstRate: number;
  igstAmount: number;
  totalTax: number;
}

/**
 * Consolidated calculation results across all line items & bill-level discounts
 */
export interface GSTCalculationResult {
  isInterState: boolean;
  businessStateCode: string;
  placeOfSupply: string;
  placeOfSupplyCode: string;
  subtotal: number;
  totalItemDiscount: number;
  billDiscountType: DiscountType;
  billDiscountValue: number;
  billDiscountAmount: number;
  totalDiscount?: number;
  taxableAmount: number;
  totalCGST: number;
  totalSGST: number;
  totalIGST: number;
  totalTax: number;
  roundOff: number;
  grandTotal: number;
  hsnSummary: GSTBreakdownItem[];
}

/**
 * Payment tender methods
 */
export type PaymentMethod =
  | "CASH"
  | "UPI"
  | "CARD"
  | "BANK_TRANSFER"
  | "SPLIT"
  | "CREDIT"
  | "OTHER";

/**
 * Recorded payment installment or tender details
 */
export interface PaymentRecord {
  id: string;
  amount: number;
  method: PaymentMethod;
  tenderedCash?: number;
  changeReturned?: number;
  transactionReference?: string;
  cardLast4?: string;
  bankName?: string;
  paidAt: string;
  notes?: string;
}

/**
 * Split tender breakdown item
 */
export interface SplitPaymentDetail {
  id: string;
  method: PaymentMethod;
  amount: number;
  reference?: string;
}

/**
 * Invoice Status Lifecycle
 */
export type InvoiceStatus =
  | "PAID"
  | "PARTIAL"
  | "UNPAID"
  | "CANCELLED"
  | "RETURNED";

/**
 * Invoice document type
 */
export type InvoiceType = "TAX_INVOICE" | "BILL_OF_SUPPLY" | "CREDIT_NOTE";

/**
 * Complete, production-grade Invoice record
 */
export interface Invoice {
  id: string;
  invoiceNumber: string; // e.g., "INV-2026-0001"
  invoiceDate: string; // YYYY-MM-DD
  dueDate: string; // YYYY-MM-DD
  invoiceType: InvoiceType;
  status: InvoiceStatus;
  business: BusinessProfile;
  customer: CustomerSummary;
  placeOfSupply: string;
  placeOfSupplyCode: string;
  reverseCharge: boolean;
  items: InvoiceItem[];
  subtotal: number;
  itemDiscountTotal: number;
  billDiscountType: DiscountType;
  billDiscountValue: number;
  billDiscountAmount: number;
  totalDiscount?: number;
  taxableAmount: number;
  cgstTotal: number;
  sgstTotal: number;
  igstTotal: number;
  totalTax: number;
  roundOff: number;
  grandTotal: number;
  amountPaid: number;
  balanceDue: number;
  hsnBreakdown: GSTBreakdownItem[];
  payments: PaymentRecord[];
  notes?: string;
  termsAndConditions?: string[];
  cashierName?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Filter and query parameters for querying historical invoices
 */
export interface InvoiceFilterParams {
  searchTerm?: string;
  status?: InvoiceStatus | "ALL";
  dateRange?: string;
  startDate?: string;
  endDate?: string;
  customerId?: string;
  minAmount?: number;
  maxAmount?: number;
  sortBy?: "date" | "invoiceNumber" | "grandTotal" | "balanceDue";
  sortOrder?: "asc" | "desc";
}
