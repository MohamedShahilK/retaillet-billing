/**
 * @fileoverview Strict TypeScript Domain Interfaces for Retaillet Supplier Management
 * @module types/supplier-management
 *
 * Requirements & Standards:
 * - Conforms strictly to Retaillet Engineering & UI Standards v1.2.0 (STANDARDS.md)
 * - Complete data modeling for enterprise procurement, vendor 360 profiles,
 *   statutory GSTIN compliance, accounts payable tracking, and disbursement ledgers.
 * - Production-grade strict typing with zero runtime vulnerabilities.
 *
 * @author Senior Development Team
 */

/**
 * Standard commercial credit and payment terms agreed with wholesale suppliers
 */
export type PaymentTerms =
  | "Net 15"
  | "Net 30"
  | "Net 45"
  | "Net 60"
  | "Cash on Delivery"
  | "Due on Receipt"
  | "Advance";

/**
 * Operational eligibility status of the supplier
 */
export type SupplierStatus = "Active" | "Inactive";

/**
 * Banking and financial settlement details for vendor disbursement
 */
export interface BankAccountDetails {
  /** Commercial banking institution name (e.g. HDFC Bank, State Bank of India) */
  bankName: string;
  /** Legal account number for wire transfers and RTGS */
  accountNumber: string;
  /** Indian Financial System Code (IFSC) or international SWIFT/BIC code */
  ifscOrSwiftCode: string;
  /** Beneficiary name matching statutory bank account records */
  accountHolderName: string;
  /** Commercial account classification */
  accountType: "Current" | "Savings";
  /** Branch location or identifier */
  branchName?: string;
}

/**
 * Registered corporate or warehouse physical address
 */
export interface BusinessAddress {
  /** Street address line, building name, unit / floor number */
  street: string;
  /** Municipality / City */
  city: string;
  /** State / Province / Territory */
  state: string;
  /** Postal / PIN code */
  postalCode: string;
  /** Country of incorporation */
  country: string;
}

/**
 * Core Supplier Entity Interface
 */
export interface Supplier {
  /** Unique statutory identifier (UUID v4) */
  id: string;
  /** Corporate or registered legal entity name */
  companyName: string;
  /** Primary account representative or key contact person */
  contactPerson: string;
  /** Primary business phone number */
  phone: string;
  /** Optional secondary mobile or direct WhatsApp number */
  mobileNumber?: string;
  /** Procurement and invoicing email address */
  email: string;
  /** Registered corporate headquarters or dispatch warehouse address */
  address: BusinessAddress;
  /** 15-character statutory GST identification number (GSTIN) */
  gstin: string;
  /** Commercial credit terms */
  paymentTerms: PaymentTerms;
  /** Cumulative lifetime procurement spend with this vendor */
  totalPurchases: number;
  /** Current accounts payable balance owed to this vendor */
  pendingBalance: number;
  /** Bank account details for NEFT/RTGS/Cheque disbursements */
  bankDetails: BankAccountDetails;
  /** Operational status determining purchasing eligibility */
  status: SupplierStatus;
  /** Industry category or product segment */
  category?: string;
  /** Optional commercial notes or credit notes */
  notes?: string;
  /** Timestamp when supplier record was created (ISO 8601) */
  createdAt: string;
  /** Timestamp when supplier record was last modified (ISO 8601) */
  updatedAt: string;
}

/**
 * Status of an individual purchase bill
 */
export type BillPaymentStatus = "Paid" | "Partially Paid" | "Unpaid" | "Overdue";

/**
 * Purchase Bill / Invoice record received from vendor
 */
export interface PurchaseBill {
  /** Unique bill identifier (UUID v4) */
  id: string;
  /** Vendor reference invoice or bill serial (e.g. PB-2024-001) */
  billNumber: string;
  /** Foreign key pointing to Supplier.id */
  supplierId: string;
  /** Denormalized supplier company name for fast rendering */
  supplierName: string;
  /** Invoice issuance date (YYYY-MM-DD) */
  billDate: string;
  /** Payment due date according to agreed payment terms (YYYY-MM-DD) */
  dueDate: string;
  /** Gross invoice total amount */
  totalAmount: number;
  /** Cumulative amount disbursed against this bill */
  paidAmount: number;
  /** Remaining unpaid accounts payable balance */
  balanceAmount: number;
  /** Settlement status of the bill */
  status: BillPaymentStatus;
  /** Number of line items or inventory SKUs included */
  itemsCount: number;
  /** Line item summary or description */
  summary?: string;
  /** Optional internal memo or procurement notes */
  notes?: string;
  /** Record creation timestamp (ISO 8601) */
  createdAt: string;
}

/**
 * Supported payment disbursement channels
 */
export type PaymentDisbursementMethod = "Cheque" | "NEFT/RTGS" | "UPI" | "Cash";

/**
 * Settlement status of the payment transaction
 */
export type PaymentRecordStatus = "Completed" | "Pending" | "Failed";

/**
 * Supplier Payment Disbursement Ledger Record
 */
export interface SupplierPaymentRecord {
  /** Unique disbursement voucher identifier (UUID v4) */
  id: string;
  /** Human-readable sequential voucher number (e.g. VCH-PAY-2024-0042) */
  paymentNumber: string;
  /** Target supplier identifier */
  supplierId: string;
  /** Target supplier legal name */
  supplierName: string;
  /** Total monetary disbursement amount */
  amount: number;
  /** Disbursement execution date (YYYY-MM-DD) */
  paymentDate: string;
  /** Settlement channel utilized */
  paymentMethod: PaymentDisbursementMethod;
  /** Statutory or banking reference string (Cheque No, UTR Ref, UPI Transaction ID) */
  referenceNumber: string;
  /** Optional specific purchase bill against which payment is matched */
  allocatedBillId?: string;
  /** Denormalized bill reference number */
  allocatedBillNumber?: string;
  /** Disbursing corporate bank account or cash vault name */
  sourceAccount?: string;
  /** Auditor or accountant internal memo */
  notes?: string;
  /** System operator or finance manager who recorded the transaction */
  recordedBy: string;
  /** Transaction status */
  status: PaymentRecordStatus;
  /** Timestamp when payment was recorded (ISO 8601) */
  createdAt: string;
}

/**
 * Aggregated Accounts Payable & Procurement Summary Metrics
 */
export interface SupplierPayablesSummary {
  /** Total outstanding accounts payable balance across all suppliers */
  totalPayables: number;
  /** Total overdue accounts payable past their due date */
  overduePayables: number;
  /** Accounts payable maturing within the upcoming 7 calendar days */
  dueIn7Days: number;
  /** Lifetime cumulative procurement purchases across all vendors */
  lifetimePurchases: number;
  /** Count of operational active suppliers */
  activeSuppliersCount: number;
  /** Count of total registered suppliers */
  totalSuppliersCount: number;
}

/**
 * Filter and sorting criteria for supplier directory querying
 */
export interface SupplierFilterCriteria {
  /** Fulltext search string matching company name, contact, phone, GSTIN */
  searchQuery: string;
  /** Filter by active/inactive status */
  status: "All" | SupplierStatus;
  /** Filter by commercial credit terms */
  paymentTerms: "All" | PaymentTerms;
  /** Filter by balance condition */
  balanceFilter: "All" | "With Pending Balance" | "Zero Balance";
  /** Category segment filter */
  category: "All" | string;
  /** Field to order records by */
  sortBy: "companyName" | "totalPurchases" | "pendingBalance" | "createdAt";
  /** Sort order */
  sortDirection: "asc" | "desc";
}
