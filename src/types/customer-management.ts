/**
 * @fileoverview Strict TypeScript interfaces and domain models for Customer Management
 * @module types/customer-management
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI & Engineering Standards v1.2.0 (STANDARDS.md)
 * - Strict type safety for Customer Profiles, Billing/Shipping Addresses, GSTIN validation,
 *   Credit Limit administration, Ledger Balances, and Transaction Histories.
 * - Zero any types, complete TSDoc annotations.
 *
 * @author Senior Development Team
 */

/**
 * Customer classification types supported across POS and B2B workflows
 */
export type CustomerType = "Retail" | "Wholesale" | "Corporate" | "VIP";

/**
 * Account operational status
 */
export type CustomerStatus = "Active" | "Inactive";

/**
 * Structured physical and fiscal postal address
 */
export interface Address {
  /** Street line / building / suite */
  street: string;
  /** City or municipal district */
  city: string;
  /** State, province, or union territory */
  state: string;
  /** PIN code / ZIP postal code */
  postalCode: string;
  /** Country of residence or legal incorporation */
  country: string;
}

/**
 * Core Customer Entity Model
 */
export interface Customer {
  /** Unique Customer UUID */
  id: string;
  /** Full personal or enterprise entity name */
  name: string;
  /** Primary mobile telephone number (used for POS lookup and SMS invoices) */
  mobile: string;
  /** Contact email address for digital statements and invoices */
  email: string;
  /** Primary billing address */
  billingAddress: Address;
  /** Optional secondary delivery or warehouse shipping address */
  shippingAddress?: Address;
  /** Statutory 15-character Goods & Services Tax Identification Number (GSTIN) */
  gstin?: string;
  /** Customer market segment */
  customerType: CustomerType;
  /** Maximum authorized credit line for credit billing */
  creditLimit: number;
  /** Cumulative lifetime spend (gross purchases) */
  totalPurchases: number;
  /** Outstanding accounts receivable currently due */
  outstandingBalance: number;
  /** Cumulative loyalty rewards score / points */
  loyaltyPoints: number;
  /** Operational account status */
  status: CustomerStatus;
  /** Timestamp when customer was registered */
  createdAt: string;
  /** Timestamp of most recent profile modification */
  updatedAt: string;
  /** Internal sales or credit assessment notes */
  notes?: string;
}

/**
 * Individual Invoice / Purchase Record tied to a customer
 */
export interface CustomerPurchaseRecord {
  /** Unique Invoice UUID or identifier */
  id: string;
  /** Human-readable invoice number (e.g., INV-2024-0084) */
  invoiceNumber: string;
  /** Customer UUID reference */
  customerId: string;
  /** Date of transaction in ISO format (YYYY-MM-DD or full timestamp) */
  date: string;
  /** Total billed gross invoice amount */
  totalAmount: number;
  /** Amount paid at time of sale */
  amountPaid: number;
  /** Remaining unpaid amount due */
  amountDue: number;
  /** Settlement status of the invoice */
  status: "Paid" | "Partially Paid" | "Unpaid" | "Overdue";
  /** Payment method used at checkout */
  paymentMethod?: string;
  /** Total quantity of line items purchased */
  itemsCount: number;
  /** Textual summary of primary items in the order */
  itemsSummary?: string;
}

/**
 * Supported payment methods for accounts receivable dues collection
 */
export type PaymentMode = "Cash" | "UPI" | "Card" | "Bank Transfer" | "Cheque";

/**
 * Payment Receipt generated upon settling customer balance
 */
export interface CustomerPaymentReceipt {
  /** Unique receipt UUID */
  id: string;
  /** System generated alphanumeric receipt code (e.g., RCPT-2024-001) */
  receiptNumber: string;
  /** Customer UUID reference */
  customerId: string;
  /** Customer entity name at the time of payment */
  customerName: string;
  /** Date and time payment was recorded (ISO string) */
  date: string;
  /** Monetary amount received and credited to customer ledger */
  amount: number;
  /** Method of payment settlement */
  paymentMode: PaymentMode;
  /** External transaction reference (UTR, Cheque number, Auth code) */
  transactionReference?: string;
  /** List of invoice numbers this payment was allocated against */
  allocatedInvoices?: string[];
  /** Remarks or cashier notes recorded with payment */
  notes?: string;
  /** Name of cashier or system user who received payment */
  receivedBy?: string;
  /** Customer balance remaining after this payment */
  balanceAfterPayment?: number;
}

/**
 * Aging breakdown of outstanding debt
 */
export interface AgingDebtBucket {
  /** Aging range label (e.g., "0-30 Days", "31-60 Days", etc.) */
  label: string;
  /** Total monetary balance in this aging tier */
  amount: number;
  /** Number of customers in this aging bracket */
  customerCount: number;
  /** Percentage of total outstanding dues */
  percentage: number;
  /** Risk severity tier */
  severity: "normal" | "warning" | "critical";
}

/**
 * Summary metrics of total receivables and debt health
 */
export interface OutstandingDuesSummary {
  /** Aggregate unpaid accounts receivable across all customers */
  totalReceivables: number;
  /** Count of customers currently carrying non-zero dues */
  customersWithDuesCount: number;
  /** Count of customers with overdue invoices exceeding 60+ days */
  overdueCount: number;
  /** Debt aging distribution */
  agingBuckets: {
    current: number; // 0-30 days
    aging30to60: number; // 31-60 days
    aging60to90: number; // 61-90 days
    aging90Plus: number; // 90+ days
  };
}

/**
 * Customer 360-degree Lifetime Key Performance Indicators
 */
export interface CustomerLifetimeKPIs {
  /** Total number of invoices issued */
  totalOrders: number;
  /** Average monetary value per order */
  averageOrderValue: number;
  /** Gross lifetime spend */
  lifetimeSpend: number;
  /** Unpaid balance due */
  unpaidBalance: number;
  /** Credit line limit */
  creditLimit: number;
  /** Remaining available credit line */
  availableCredit: number;
  /** Percentage of credit limit utilized */
  creditUtilizationPercentage: number;
  /** Reward points balance */
  loyaltyPoints: number;
}

/**
 * Customer create and edit form state payload
 */
export interface CustomerFormData {
  name: string;
  mobile: string;
  email: string;
  customerType: CustomerType;
  status: CustomerStatus;
  creditLimit: number;
  initialBalance?: number;
  gstin?: string;
  notes?: string;
  billingAddress: Address;
  sameAsBilling: boolean;
  shippingAddress: Address;
}

/**
 * Regex pattern for validating standard 15-character Indian GSTIN
 * Format: 2 digits (State) + 5 letters (PAN) + 4 digits + 1 letter + 1 char + 'Z' + 1 checksum
 */
export const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

/**
 * Validates a GSTIN string against statutory rules.
 *
 * @param gstin - Alphanumeric GSTIN candidate
 * @returns Object with validity status and explanatory message
 */
export function validateGSTIN(gstin?: string): { isValid: boolean; message?: string } {
  if (!gstin || gstin.trim() === "") {
    return { isValid: true }; // GSTIN is optional for Retail consumers
  }
  const clean = gstin.trim().toUpperCase();
  if (clean.length !== 15) {
    return {
      isValid: false,
      message: `GSTIN must be exactly 15 characters long (currently ${clean.length})`,
    };
  }
  if (!GSTIN_REGEX.test(clean)) {
    return {
      isValid: false,
      message: "Invalid GSTIN format. Expected: 2 state digits + 10-char PAN + 1 entity + 'Z' + 1 checksum.",
    };
  }
  return { isValid: true };
}

/**
 * Validates mobile number format (standard 10-15 digits allowing leading plus)
 *
 * @param mobile - Phone number string
 * @returns Boolean validity flag
 */
export function validateMobileNumber(mobile: string): boolean {
  const digits = mobile.replace(/[^0-9]/g, "");
  return digits.length >= 10 && digits.length <= 15;
}

/**
 * Real-time helper to detect duplicate mobile numbers among registered customers
 *
 * @param mobile - Candidate mobile number
 * @param excludeCustomerId - Current customer UUID when editing existing record
 * @param existingCustomers - Array of all known customers
 * @returns True if duplicate mobile is found
 */
export function checkDuplicateMobile(
  mobile: string,
  excludeCustomerId?: string,
  existingCustomers: Customer[] = []
): boolean {
  if (!mobile || !mobile.trim()) return false;
  const cleanMobile = mobile.replace(/[^0-9]/g, "");
  return existingCustomers.some((c) => {
    if (excludeCustomerId && c.id === excludeCustomerId) return false;
    const existingClean = c.mobile.replace(/[^0-9]/g, "");
    return existingClean === cleanMobile;
  });
}
