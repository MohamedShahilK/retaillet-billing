/**
 * @fileoverview High-Fidelity Mock Data Store for Retaillet Supplier Management
 * @module data/mock-suppliers
 *
 * Requirements & Standards:
 * - Conforms strictly to Retaillet Engineering & UI Standards v1.2.0 (STANDARDS.md)
 * - Realistic wholesale distributors, manufacturers, and logistics partners
 * - Statutory 15-character GSTINs conforming to Indian GST State Code & PAN formats
 * - Realistic banking information (IFSC, Swift, account structures)
 * - Cohesive purchase bills and payment ledger histories for Accounts Payable auditing
 *
 * @author Senior Development Team
 */

import {
  Supplier,
  PurchaseBill,
  SupplierPaymentRecord,
  SupplierPayablesSummary,
} from "@/types/supplier-management";

/**
 * Initial Catalog of Wholesale Suppliers & Distributors
 */
export const MOCK_SUPPLIERS: Supplier[] = [
  {
    id: "sup-001",
    companyName: "Hindustan Agro Foods Pvt Ltd",
    contactPerson: "Rajesh Sharma",
    phone: "+91 22 2834 1234",
    mobileNumber: "+91 98201 12345",
    email: "procurement@hindustanagro.com",
    address: {
      street: "Plot 42, MIDC Industrial Area, Andheri East",
      city: "Mumbai",
      state: "Maharashtra",
      postalCode: "400093",
      country: "India",
    },
    gstin: "27AABCH1234F1Z8",
    paymentTerms: "Net 30",
    totalPurchases: 3450000,
    pendingBalance: 148500,
    bankDetails: {
      bankName: "HDFC Bank",
      accountNumber: "50200012345678",
      ifscOrSwiftCode: "HDFC0000042",
      accountHolderName: "Hindustan Agro Foods Pvt Ltd",
      accountType: "Current",
      branchName: "Andheri East Corporate",
    },
    status: "Active",
    category: "FMCG & Groceries",
    notes: "Primary distributor for packaged grains, pulses, and organic wheat flour.",
    createdAt: "2024-01-15T09:30:00Z",
    updatedAt: "2024-11-10T14:20:00Z",
  },
  {
    id: "sup-002",
    companyName: "Amul Dairy & Cold Chain Logistics",
    contactPerson: "Vikram Patel",
    phone: "+91 79 2658 9000",
    mobileNumber: "+91 98980 45678",
    email: "billing@amulsupply.co.in",
    address: {
      street: "Dairy Circle, Anand Highway",
      city: "Anand",
      state: "Gujarat",
      postalCode: "388001",
      country: "India",
    },
    gstin: "24AAACA1234M1Z5",
    paymentTerms: "Net 15",
    totalPurchases: 2890000,
    pendingBalance: 82400,
    bankDetails: {
      bankName: "State Bank of India",
      accountNumber: "38901234567",
      ifscOrSwiftCode: "SBIN0000312",
      accountHolderName: "Amul Dairy Logistics Division",
      accountType: "Current",
      branchName: "Anand Main Commercial",
    },
    status: "Active",
    category: "Dairy & Frozen",
    notes: "Cold storage perishable supplier. Daily milk and butter delivery schedule.",
    createdAt: "2024-02-01T10:00:00Z",
    updatedAt: "2024-11-12T16:45:00Z",
  },
  {
    id: "sup-003",
    companyName: "OmniCore Electronics & POS Tech",
    contactPerson: "Ananya Sen",
    phone: "+91 80 4123 7890",
    mobileNumber: "+91 97412 34567",
    email: "accounts@omnicoretech.in",
    address: {
      street: "12 Electronic City Phase 1, Hosur Road",
      city: "Bengaluru",
      state: "Karnataka",
      postalCode: "560100",
      country: "India",
    },
    gstin: "29AAACN8901E1Z4",
    paymentTerms: "Net 45",
    totalPurchases: 5120000,
    pendingBalance: 325000,
    bankDetails: {
      bankName: "ICICI Bank",
      accountNumber: "000205009876",
      ifscOrSwiftCode: "ICIC0000002",
      accountHolderName: "OmniCore Technologies Pvt Ltd",
      accountType: "Current",
      branchName: "Electronic City Branch",
    },
    status: "Active",
    category: "Hardware & POS Terminals",
    notes: "Barcode scanners, thermal receipt printers, and point-of-sale touchscreens.",
    createdAt: "2023-11-18T11:15:00Z",
    updatedAt: "2024-11-14T11:00:00Z",
  },
  {
    id: "sup-004",
    companyName: "PrimePack Industrial Solutions",
    contactPerson: "Devendra Mehta",
    phone: "+91 11 2875 4321",
    mobileNumber: "+91 98112 98765",
    email: "dispatch@primepacksolutions.com",
    address: {
      street: "B-14 Okhla Industrial Area Phase II",
      city: "New Delhi",
      state: "Delhi",
      postalCode: "110020",
      country: "India",
    },
    gstin: "07AAACR4567D1Z2",
    paymentTerms: "Net 30",
    totalPurchases: 1280000,
    pendingBalance: 0,
    bankDetails: {
      bankName: "Axis Bank",
      accountNumber: "914020012345678",
      ifscOrSwiftCode: "UTIB0000140",
      accountHolderName: "PrimePack Industrial Solutions LLP",
      accountType: "Current",
      branchName: "Okhla Phase II",
    },
    status: "Active",
    category: "Packaging & Logistics",
    notes: "Eco-friendly carry bags, corrugated shipping boxes, and stretch wraps.",
    createdAt: "2024-03-10T14:00:00Z",
    updatedAt: "2024-11-05T09:10:00Z",
  },
  {
    id: "sup-005",
    companyName: "Golden Harvest Beverages Hub",
    contactPerson: "Gurpreet Singh",
    phone: "+91 172 278 9900",
    mobileNumber: "+91 98721 34567",
    email: "sales@goldenharvestbeverages.in",
    address: {
      street: "Industrial Area Phase 1, Near Rail Siding",
      city: "Panchkula",
      state: "Haryana",
      postalCode: "134113",
      country: "India",
    },
    gstin: "06AABCT3456B1Z9",
    paymentTerms: "Cash on Delivery",
    totalPurchases: 980000,
    pendingBalance: 34200,
    bankDetails: {
      bankName: "Kotak Mahindra Bank",
      accountNumber: "7812903456",
      ifscOrSwiftCode: "KKBK0000281",
      accountHolderName: "Golden Harvest Beverages Hub",
      accountType: "Current",
      branchName: "Panchkula Sector 8",
    },
    status: "Active",
    category: "Beverages & Syrups",
    notes: "Cold pressed juices, craft sodas, tonic water, and premium flavored syrups.",
    createdAt: "2024-04-12T08:45:00Z",
    updatedAt: "2024-11-13T17:30:00Z",
  },
  {
    id: "sup-006",
    companyName: "Zenith Paper Mills & Thermal Rolls",
    contactPerson: "Meenakshi Sundaram",
    phone: "+91 44 2827 6543",
    mobileNumber: "+91 94440 12389",
    email: "support@zenithpapermills.com",
    address: {
      street: "88 Mount Road, Guindy Industrial Estate",
      city: "Chennai",
      state: "Tamil Nadu",
      postalCode: "600032",
      country: "India",
    },
    gstin: "33AABCS7890C1Z7",
    paymentTerms: "Due on Receipt",
    totalPurchases: 640000,
    pendingBalance: 12850,
    bankDetails: {
      bankName: "Punjab National Bank",
      accountNumber: "0145002100087654",
      ifscOrSwiftCode: "PUNB0014500",
      accountHolderName: "Zenith Paper Mills",
      accountType: "Current",
      branchName: "Guindy SME Branch",
    },
    status: "Active",
    category: "Store Supplies & Paper",
    notes: "Thermal receipt paper rolls (80mm & 58mm) and POS barcode labels.",
    createdAt: "2024-05-02T13:20:00Z",
    updatedAt: "2024-11-08T15:15:00Z",
  },
  {
    id: "sup-007",
    companyName: "Heritage Spices & Condiments Ltd",
    contactPerson: "Sunil Nair",
    phone: "+91 484 239 8765",
    mobileNumber: "+91 98470 54321",
    email: "orders@heritagespices.in",
    address: {
      street: "Spice Market Road, Mattancherry",
      city: "Kochi",
      state: "Kerala",
      postalCode: "682002",
      country: "India",
    },
    gstin: "32AABCH5678A1Z1",
    paymentTerms: "Net 15",
    totalPurchases: 1450000,
    pendingBalance: 48700,
    bankDetails: {
      bankName: "Federal Bank",
      accountNumber: "10420200054321",
      ifscOrSwiftCode: "FDRL0001042",
      accountHolderName: "Heritage Spices & Condiments Ltd",
      accountType: "Current",
      branchName: "Mattancherry Commercial",
    },
    status: "Active",
    category: "Organic Spices & Condiments",
    notes: "Cardamom, black pepper, cinnamon, and artisanal spice blends.",
    createdAt: "2024-02-18T10:30:00Z",
    updatedAt: "2024-11-09T12:00:00Z",
  },
  {
    id: "sup-008",
    companyName: "Evergreen Organic Farms Wholesale",
    contactPerson: "Pooja Deshmukh",
    phone: "+91 20 2567 4321",
    mobileNumber: "+91 98220 67890",
    email: "vendor@evergreenorganic.com",
    address: {
      street: "Pune-Nashik Highway, Chakan",
      city: "Pune",
      state: "Maharashtra",
      postalCode: "410501",
      country: "India",
    },
    gstin: "27AAACE9876P1Z3",
    paymentTerms: "Advance",
    totalPurchases: 850000,
    pendingBalance: 0,
    bankDetails: {
      bankName: "HDFC Bank",
      accountNumber: "50200098765432",
      ifscOrSwiftCode: "HDFC0000180",
      accountHolderName: "Evergreen Organic Farms",
      accountType: "Current",
      branchName: "Chakan Industrial Area",
    },
    status: "Active",
    category: "Fresh Farm Produce",
    notes: "Direct farm produce supplier with organic certified compliance.",
    createdAt: "2024-06-01T09:00:00Z",
    updatedAt: "2024-10-25T11:30:00Z",
  },
  {
    id: "sup-009",
    companyName: "Vertex Commercial Shelving & Hardware",
    contactPerson: "Rahul Singhania",
    phone: "+91 124 456 7890",
    mobileNumber: "+91 99100 87654",
    email: "corporate@vertexshelving.com",
    address: {
      street: "Udyog Vihar Phase IV, Sector 18",
      city: "Gurugram",
      state: "Haryana",
      postalCode: "122016",
      country: "India",
    },
    gstin: "06AAACV1234K1Z0",
    paymentTerms: "Net 60",
    totalPurchases: 2100000,
    pendingBalance: 118000,
    bankDetails: {
      bankName: "IndusInd Bank",
      accountNumber: "201000876543",
      ifscOrSwiftCode: "INDB0000045",
      accountHolderName: "Vertex Shelving Systems LLP",
      accountType: "Current",
      branchName: "Cyber City Gurugram",
    },
    status: "Inactive",
    category: "Store Fixtures & Shelving",
    notes: "Account temporarily inactive due to annual price and logistics SLA renegotiation.",
    createdAt: "2023-09-14T15:20:00Z",
    updatedAt: "2024-11-01T14:10:00Z",
  },
];

/**
 * Historical and Pending Purchase Bills
 */
export const MOCK_PURCHASE_BILLS: PurchaseBill[] = [
  {
    id: "bill-001",
    billNumber: "PB-2024-0101",
    supplierId: "sup-001",
    supplierName: "Hindustan Agro Foods Pvt Ltd",
    billDate: "2024-10-15",
    dueDate: "2024-11-14",
    totalAmount: 148500,
    paidAmount: 0,
    balanceAmount: 148500,
    status: "Overdue",
    itemsCount: 12,
    summary: "Bulk Wheat Flour (5000kg), Basmati Rice (2500kg), Toor Dal (1000kg)",
    notes: "Grace period expired on Nov 14. High-priority vendor settlement required.",
    createdAt: "2024-10-15T11:00:00Z",
  },
  {
    id: "bill-002",
    billNumber: "PB-2024-0092",
    supplierId: "sup-001",
    supplierName: "Hindustan Agro Foods Pvt Ltd",
    billDate: "2024-09-10",
    dueDate: "2024-10-10",
    totalAmount: 125000,
    paidAmount: 125000,
    balanceAmount: 0,
    status: "Paid",
    itemsCount: 8,
    summary: "Refined Sunflower Oil (1000L), Mustard Oil (500L)",
    notes: "Settled in full via NEFT UTR #HDFC09283741.",
    createdAt: "2024-09-10T14:30:00Z",
  },
  {
    id: "bill-003",
    billNumber: "PB-2024-0104",
    supplierId: "sup-002",
    supplierName: "Amul Dairy & Cold Chain Logistics",
    billDate: "2024-11-01",
    dueDate: "2024-11-16",
    totalAmount: 82400,
    paidAmount: 0,
    balanceAmount: 82400,
    status: "Unpaid",
    itemsCount: 6,
    summary: "Pasteurized Milk Crates (1200L), Salted Butter (300kg), Cheese Blocks (150kg)",
    notes: "Payment due within 24 hours under Net 15 commercial credit agreement.",
    createdAt: "2024-11-01T08:15:00Z",
  },
  {
    id: "bill-004",
    billNumber: "PB-2024-0088",
    supplierId: "sup-002",
    supplierName: "Amul Dairy & Cold Chain Logistics",
    billDate: "2024-10-15",
    dueDate: "2024-10-30",
    totalAmount: 94000,
    paidAmount: 94000,
    balanceAmount: 0,
    status: "Paid",
    itemsCount: 5,
    summary: "Yogurt Tubs (800 units), Paneer (400kg)",
    notes: "Settled via corporate RTGS.",
    createdAt: "2024-10-15T09:00:00Z",
  },
  {
    id: "bill-005",
    billNumber: "PB-2024-0098",
    supplierId: "sup-003",
    supplierName: "OmniCore Electronics & POS Tech",
    billDate: "2024-10-05",
    dueDate: "2024-11-19",
    totalAmount: 475000,
    paidAmount: 150000,
    balanceAmount: 325000,
    status: "Partially Paid",
    itemsCount: 15,
    summary: "8x POS Terminals (Dual Display), 10x 2D Barcode Scanners, 8x Cash Drawers",
    notes: "Advance 30% ($150,000) disbursed upon delivery. Remaining $325,000 due Nov 19.",
    createdAt: "2024-10-05T16:00:00Z",
  },
  {
    id: "bill-006",
    billNumber: "PB-2024-0075",
    supplierId: "sup-004",
    supplierName: "PrimePack Industrial Solutions",
    billDate: "2024-10-01",
    dueDate: "2024-10-31",
    totalAmount: 64000,
    paidAmount: 64000,
    balanceAmount: 0,
    status: "Paid",
    itemsCount: 4,
    summary: "Custom Branded Paper Shopping Bags (20,000 units), Biodegradable Pouches",
    notes: "Settled on schedule on Oct 28.",
    createdAt: "2024-10-01T10:00:00Z",
  },
  {
    id: "bill-007",
    billNumber: "PB-2024-0108",
    supplierId: "sup-005",
    supplierName: "Golden Harvest Beverages Hub",
    billDate: "2024-11-10",
    dueDate: "2024-11-17",
    totalAmount: 34200,
    paidAmount: 0,
    balanceAmount: 34200,
    status: "Unpaid",
    itemsCount: 9,
    summary: "120 Cases Sparkling Water, 80 Cases Organic Ginger Ale, 50kg Syrups",
    notes: "Cash on delivery consignment; credit invoice pending accounts clearing.",
    createdAt: "2024-11-10T12:00:00Z",
  },
  {
    id: "bill-008",
    billNumber: "PB-2024-0105",
    supplierId: "sup-006",
    supplierName: "Zenith Paper Mills & Thermal Rolls",
    billDate: "2024-11-08",
    dueDate: "2024-11-12",
    totalAmount: 12850,
    paidAmount: 0,
    balanceAmount: 12850,
    status: "Overdue",
    itemsCount: 3,
    summary: "500 Rolls 80mm Thermal Paper, 300 Rolls Barcode Direct Thermal Labels",
    notes: "Overdue by 3 days. Instant UPI transfer recommended.",
    createdAt: "2024-11-08T15:00:00Z",
  },
  {
    id: "bill-009",
    billNumber: "PB-2024-0102",
    supplierId: "sup-007",
    supplierName: "Heritage Spices & Condiments Ltd",
    billDate: "2024-10-28",
    dueDate: "2024-11-12",
    totalAmount: 48700,
    paidAmount: 0,
    balanceAmount: 48700,
    status: "Overdue",
    itemsCount: 7,
    summary: "25kg Malabar Green Cardamom, 100kg Tellicherry Black Pepper, 50kg Organic Cinnamon",
    notes: "Payment overdue by 3 days.",
    createdAt: "2024-10-28T11:45:00Z",
  },
  {
    id: "bill-010",
    billNumber: "PB-2024-0060",
    supplierId: "sup-009",
    supplierName: "Vertex Commercial Shelving & Hardware",
    billDate: "2024-09-01",
    dueDate: "2024-10-31",
    totalAmount: 118000,
    paidAmount: 0,
    balanceAmount: 118000,
    status: "Overdue",
    itemsCount: 10,
    summary: "Heavy duty aisle gondola shelving, end-cap display racks, wire baskets",
    notes: "Payment on hold pending delivery audit of 2 missing end-caps.",
    createdAt: "2024-09-01T13:00:00Z",
  },
];

/**
 * Historical Payment Disbursement Records
 */
export const MOCK_PAYMENT_RECORDS: SupplierPaymentRecord[] = [
  {
    id: "pay-001",
    paymentNumber: "VCH-PAY-2024-0081",
    supplierId: "sup-001",
    supplierName: "Hindustan Agro Foods Pvt Ltd",
    amount: 125000,
    paymentDate: "2024-10-09",
    paymentMethod: "NEFT/RTGS",
    referenceNumber: "UTR-HDFC-9847120938",
    allocatedBillId: "bill-002",
    allocatedBillNumber: "PB-2024-0092",
    sourceAccount: "HDFC Primary Corporate Current A/C (*4819)",
    notes: "Payment cleared for edible oil procurement consignment.",
    recordedBy: "Finance Lead (P. Kulkarni)",
    status: "Completed",
    createdAt: "2024-10-09T16:20:00Z",
  },
  {
    id: "pay-002",
    paymentNumber: "VCH-PAY-2024-0086",
    supplierId: "sup-002",
    supplierName: "Amul Dairy & Cold Chain Logistics",
    amount: 94000,
    paymentDate: "2024-10-29",
    paymentMethod: "NEFT/RTGS",
    referenceNumber: "UTR-SBIN-7728192034",
    allocatedBillId: "bill-004",
    allocatedBillNumber: "PB-2024-0088",
    sourceAccount: "HDFC Primary Corporate Current A/C (*4819)",
    notes: "Cold storage perishable clearance bill paid before due date.",
    recordedBy: "Accounts Exec (M. Tandon)",
    status: "Completed",
    createdAt: "2024-10-29T11:40:00Z",
  },
  {
    id: "pay-003",
    paymentNumber: "VCH-PAY-2024-0090",
    supplierId: "sup-003",
    supplierName: "OmniCore Electronics & POS Tech",
    amount: 150000,
    paymentDate: "2024-10-08",
    paymentMethod: "Cheque",
    referenceNumber: "CHQ-004582",
    allocatedBillId: "bill-005",
    allocatedBillNumber: "PB-2024-0098",
    sourceAccount: "ICICI Central Operating A/C (*3021)",
    notes: "Advance 30% milestone payment for new store POS hardware delivery.",
    recordedBy: "Procurement Director (R. Verma)",
    status: "Completed",
    createdAt: "2024-10-08T15:00:00Z",
  },
  {
    id: "pay-004",
    paymentNumber: "VCH-PAY-2024-0095",
    supplierId: "sup-004",
    supplierName: "PrimePack Industrial Solutions",
    amount: 64000,
    paymentDate: "2024-10-28",
    paymentMethod: "NEFT/RTGS",
    referenceNumber: "UTR-AXIS-5544332211",
    allocatedBillId: "bill-006",
    allocatedBillNumber: "PB-2024-0075",
    sourceAccount: "HDFC Primary Corporate Current A/C (*4819)",
    notes: "Settled in full for bulk carry bags batch #B24.",
    recordedBy: "Accounts Exec (M. Tandon)",
    status: "Completed",
    createdAt: "2024-10-28T14:15:00Z",
  },
  {
    id: "pay-005",
    paymentNumber: "VCH-PAY-2024-0102",
    supplierId: "sup-005",
    supplierName: "Golden Harvest Beverages Hub",
    amount: 45000,
    paymentDate: "2024-10-20",
    paymentMethod: "UPI",
    referenceNumber: "UPI-429381749281",
    sourceAccount: "Retaillet Instant Business UPI",
    notes: "Instant clearance for weekend emergency beverage restock.",
    recordedBy: "Store Manager (S. Roy)",
    status: "Completed",
    createdAt: "2024-10-20T17:10:00Z",
  },
];

/**
 * Calculates current Accounts Payable procurement summary KPIs from mock data
 */
export function calculateSupplierPayablesSummary(
  suppliers: Supplier[] = MOCK_SUPPLIERS,
  bills: PurchaseBill[] = MOCK_PURCHASE_BILLS
): SupplierPayablesSummary {
  const totalPayables = suppliers.reduce((sum, s) => sum + s.pendingBalance, 0);
  const lifetimePurchases = suppliers.reduce((sum, s) => sum + s.totalPurchases, 0);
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
 *
 * Structure:
 * - 2 digits: State Code (01-37)
 * - 10 characters: PAN of legal entity (5 letters + 4 digits + 1 letter)
 * - 1 character: Entity number within the state (1-9, A-Z)
 * - 1 character: 'Z' by default
 * - 1 character: Checksum alphanumeric character
 *
 * @param gstin - String input to validate
 * @returns Object with validity status, extracted state, and diagnostic error message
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
  if (!stateName) {
    return {
      isValid: false,
      errorMessage: `Unknown state code '${stateCode}'. Must be a valid Indian state/UT code (01-37).`,
    };
  }

  return {
    isValid: true,
    stateName,
  };
}
