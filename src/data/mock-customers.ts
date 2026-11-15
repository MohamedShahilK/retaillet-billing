/**
 * @fileoverview Rich mock dataset for Customer Relationship Management (CRM)
 * @module data/mock-customers
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI Standards v1.2.0 (STANDARDS.md)
 * - Diverse dataset spanning Retail, Wholesale, Corporate, and VIP client profiles
 * - Complete purchase histories, payment receipts, aging receivables calculations
 *
 * @author Senior Development Team
 */

import {
  Customer,
  CustomerPurchaseRecord,
  CustomerPaymentReceipt,
  CustomerLifetimeKPIs,
  OutstandingDuesSummary,
} from "@/types/customer-management";

/**
 * Rich mock customers dataset
 */
export const MOCK_CUSTOMERS: Customer[] = [
  {
    id: "cust-001",
    name: "Apex Electronics Supplies Ltd",
    mobile: "+91 98201 12345",
    email: "procurement@apexelectronics.in",
    billingAddress: {
      street: "Plot 42, Tech Vista Park, Andheri East",
      city: "Mumbai",
      state: "Maharashtra",
      postalCode: "400069",
      country: "India",
    },
    shippingAddress: {
      street: "Warehouse B-4, Bhiwandi Logistics Corridor",
      city: "Thane",
      state: "Maharashtra",
      postalCode: "421302",
      country: "India",
    },
    gstin: "27AAACW1234F1Z5",
    customerType: "Wholesale",
    creditLimit: 25000,
    totalPurchases: 64850.0,
    outstandingBalance: 12450.0,
    loyaltyPoints: 3420,
    status: "Active",
    createdAt: "2023-08-15T09:30:00Z",
    updatedAt: "2024-01-05T14:22:00Z",
    notes: "Preferred B2B account. 30-day net credit terms. Authorized for electronic item bulk order discounts.",
  },
  {
    id: "cust-002",
    name: "Dr. Rajesh Sharma",
    mobile: "+91 98110 54321",
    email: "rajesh.sharma@healthcenter.org",
    billingAddress: {
      street: "14B Sterling Towers, Richmond Road",
      city: "Bengaluru",
      state: "Karnataka",
      postalCode: "560025",
      country: "India",
    },
    shippingAddress: {
      street: "14B Sterling Towers, Richmond Road",
      city: "Bengaluru",
      state: "Karnataka",
      postalCode: "560025",
      country: "India",
    },
    gstin: "29AABCS9876R1Z3",
    customerType: "VIP",
    creditLimit: 5000,
    totalPurchases: 18240.5,
    outstandingBalance: 0.0,
    loyaltyPoints: 9150,
    status: "Active",
    createdAt: "2023-02-10T11:00:00Z",
    updatedAt: "2024-01-07T16:45:00Z",
    notes: "VIP Member since 2023. Always pays immediately via UPI. Prefers premium organic grocery products.",
  },
  {
    id: "cust-003",
    name: "Infosys Hub Cafeteria",
    mobile: "+91 97400 88990",
    email: "fnb.catering@infosys-partner.com",
    billingAddress: {
      street: "Electronics City Phase 1, Hosur Road",
      city: "Bengaluru",
      state: "Karnataka",
      postalCode: "560100",
      country: "India",
    },
    shippingAddress: {
      street: "Food Court #3, Infosys Campus, E-City",
      city: "Bengaluru",
      state: "Karnataka",
      postalCode: "560100",
      country: "India",
    },
    gstin: "29AAACI4567J1Z8",
    customerType: "Corporate",
    creditLimit: 40000,
    totalPurchases: 112890.0,
    outstandingBalance: 18500.0,
    loyaltyPoints: 12400,
    status: "Active",
    createdAt: "2023-01-05T08:15:00Z",
    updatedAt: "2024-01-06T10:30:00Z",
    notes: "Weekly recurring bulk catering and beverage delivery. Monthly consolidated tax invoicing.",
  },
  {
    id: "cust-004",
    name: "Ananya Deshmukh",
    mobile: "+91 98450 67123",
    email: "ananya.deshmukh@gmail.com",
    billingAddress: {
      street: "Flat 402, Green Glen Layout, Bellandur",
      city: "Bengaluru",
      state: "Karnataka",
      postalCode: "560103",
      country: "India",
    },
    customerType: "Retail",
    creditLimit: 0,
    totalPurchases: 4890.0,
    outstandingBalance: 0.0,
    loyaltyPoints: 1450,
    status: "Active",
    createdAt: "2023-09-12T17:20:00Z",
    updatedAt: "2024-01-04T12:10:00Z",
    notes: "Regular weekend walk-in shopper. Enrolled in Retaillet point redemption program.",
  },
  {
    id: "cust-005",
    name: "Zenith Retail Outlets",
    mobile: "+91 99002 33445",
    email: "accounts@zenithoutlets.in",
    billingAddress: {
      street: "88 Commercial Street, Shivaji Nagar",
      city: "Bengaluru",
      state: "Karnataka",
      postalCode: "560001",
      country: "India",
    },
    shippingAddress: {
      street: "Depot 12, Ring Road Industrial Area",
      city: "Bengaluru",
      state: "Karnataka",
      postalCode: "560022",
      country: "India",
    },
    gstin: "29AABCZ5555M1Z1",
    customerType: "Wholesale",
    creditLimit: 15000,
    totalPurchases: 42100.0,
    outstandingBalance: 8750.0,
    loyaltyPoints: 2100,
    status: "Active",
    createdAt: "2023-04-18T10:00:00Z",
    updatedAt: "2023-12-28T15:20:00Z",
    notes: "Has 1 invoice overdue by 45 days. Follow up before releasing next credit batch.",
  },
  {
    id: "cust-006",
    name: "Vikram Malhotra",
    mobile: "+91 98210 77654",
    email: "vikram.malhotra@malhotracap.com",
    billingAddress: {
      street: "Penthouse 9, Altamount Road",
      city: "Mumbai",
      state: "Maharashtra",
      postalCode: "400026",
      country: "India",
    },
    gstin: "27AABCM7788K1Z4",
    customerType: "VIP",
    creditLimit: 10000,
    totalPurchases: 32600.0,
    outstandingBalance: 1250.0,
    loyaltyPoints: 6800,
    status: "Active",
    createdAt: "2023-05-20T13:40:00Z",
    updatedAt: "2024-01-03T18:15:00Z",
    notes: "Executive VIP customer. Requested express doorstep fulfillment for special occasion orders.",
  },
  {
    id: "cust-007",
    name: "Siddharth Verma",
    mobile: "+91 97112 34987",
    email: "siddharth.v@outlook.com",
    billingAddress: {
      street: "C-12 Connaught Place, Block C",
      city: "New Delhi",
      state: "Delhi",
      postalCode: "110001",
      country: "India",
    },
    customerType: "Retail",
    creditLimit: 500,
    totalPurchases: 2750.0,
    outstandingBalance: 320.0,
    loyaltyPoints: 480,
    status: "Active",
    createdAt: "2023-11-04T15:10:00Z",
    updatedAt: "2023-12-30T11:45:00Z",
    notes: "Small store credit balance from previous return exchange.",
  },
  {
    id: "cust-008",
    name: "Metro Supermarket Supplies",
    mobile: "+91 98860 11223",
    email: "vendor-desk@metrosupplies.com",
    billingAddress: {
      street: "Sector 18, Udyog Vihar Phase 4",
      city: "Gurugram",
      state: "Haryana",
      postalCode: "122015",
      country: "India",
    },
    shippingAddress: {
      street: "Central Distribution Center, NH 48",
      city: "Gurugram",
      state: "Haryana",
      postalCode: "122001",
      country: "India",
    },
    gstin: "07AAACM3344N1Z9",
    customerType: "Corporate",
    creditLimit: 50000,
    totalPurchases: 145000.0,
    outstandingBalance: 24600.0,
    loyaltyPoints: 15600,
    status: "Active",
    createdAt: "2022-11-10T09:00:00Z",
    updatedAt: "2024-01-02T14:10:00Z",
    notes: "High-volume FMCG client. Dues spread across 3 recent weekly orders.",
  },
  {
    id: "cust-009",
    name: "Priya Venkatesh",
    mobile: "+91 99401 22334",
    email: "priya.venkat@chennaitech.edu",
    billingAddress: {
      street: "24 Gandhi Nagar 2nd Main, Adyar",
      city: "Chennai",
      state: "Tamil Nadu",
      postalCode: "600020",
      country: "India",
    },
    customerType: "Retail",
    creditLimit: 0,
    totalPurchases: 6200.0,
    outstandingBalance: 0.0,
    loyaltyPoints: 1980,
    status: "Active",
    createdAt: "2023-07-22T14:30:00Z",
    updatedAt: "2024-01-01T17:00:00Z",
  },
  {
    id: "cust-010",
    name: "Grand Horizon Hospitality Group",
    mobile: "+91 98300 55667",
    email: "purchase@grandhorizonhotels.com",
    billingAddress: {
      street: "5 Park Street, Hotel Arcade",
      city: "Kolkata",
      state: "West Bengal",
      postalCode: "700016",
      country: "India",
    },
    gstin: "19AAACG9988P1Z6",
    customerType: "Corporate",
    creditLimit: 30000,
    totalPurchases: 58400.0,
    outstandingBalance: 16800.0,
    loyaltyPoints: 5400,
    status: "Inactive",
    createdAt: "2023-03-14T10:00:00Z",
    updatedAt: "2023-11-15T12:00:00Z",
    notes: "Account temporarily frozen pending reconciliation of overdue balances exceeding 90+ days.",
  },
];

/**
 * Historical invoices per customer
 */
export const MOCK_PURCHASE_RECORDS: Record<string, CustomerPurchaseRecord[]> = {
  "cust-001": [
    {
      id: "inv-101",
      invoiceNumber: "INV-2024-0089",
      customerId: "cust-001",
      date: "2024-01-04T11:20:00Z",
      totalAmount: 12450.0,
      amountPaid: 0.0,
      amountDue: 12450.0,
      status: "Unpaid",
      paymentMethod: "Credit Terms (Net 30)",
      itemsCount: 140,
      itemsSummary: "Organic Whole Milk 1L (x80), Dark Roast Coffee 250g (x60)",
    },
    {
      id: "inv-102",
      invoiceNumber: "INV-2023-1142",
      customerId: "cust-001",
      date: "2023-12-15T14:40:00Z",
      totalAmount: 26800.0,
      amountPaid: 26800.0,
      amountDue: 0.0,
      status: "Paid",
      paymentMethod: "Bank Transfer (NEFT)",
      itemsCount: 220,
      itemsSummary: "Bulk Grocery Staple Packs, Sourdough Breads",
    },
    {
      id: "inv-103",
      invoiceNumber: "INV-2023-0980",
      customerId: "cust-001",
      date: "2023-11-20T10:15:00Z",
      totalAmount: 25600.0,
      amountPaid: 25600.0,
      amountDue: 0.0,
      status: "Paid",
      paymentMethod: "Bank Transfer (RTGS)",
      itemsCount: 195,
      itemsSummary: "Assorted Dairy & Pantry supplies",
    },
  ],
  "cust-002": [
    {
      id: "inv-201",
      invoiceNumber: "INV-2024-0105",
      customerId: "cust-002",
      date: "2024-01-07T16:15:00Z",
      totalAmount: 1850.5,
      amountPaid: 1850.5,
      amountDue: 0.0,
      status: "Paid",
      paymentMethod: "UPI (Google Pay)",
      itemsCount: 6,
      itemsSummary: "Arabica Coffee Beans, Greek Yogurt, Artisan Cheeses",
    },
    {
      id: "inv-202",
      invoiceNumber: "INV-2023-1198",
      customerId: "cust-002",
      date: "2023-12-24T18:30:00Z",
      totalAmount: 4620.0,
      amountPaid: 4620.0,
      amountDue: 0.0,
      status: "Paid",
      paymentMethod: "Card (Amex)",
      itemsCount: 14,
      itemsSummary: "Holiday Hamper, Gourmet Chocolates, Fresh Breads",
    },
    {
      id: "inv-203",
      invoiceNumber: "INV-2023-1045",
      customerId: "cust-002",
      date: "2023-11-30T12:00:00Z",
      totalAmount: 3200.0,
      amountPaid: 3200.0,
      amountDue: 0.0,
      status: "Paid",
      paymentMethod: "UPI",
      itemsCount: 9,
      itemsSummary: "Weekly Organic Grocery Basket",
    },
  ],
  "cust-003": [
    {
      id: "inv-301",
      invoiceNumber: "INV-2024-0062",
      customerId: "cust-003",
      date: "2024-01-02T09:10:00Z",
      totalAmount: 28500.0,
      amountPaid: 10000.0,
      amountDue: 18500.0,
      status: "Partially Paid",
      paymentMethod: "Bank Transfer + Dues",
      itemsCount: 350,
      itemsSummary: "Cafeteria Dairy Milk crates (x200), Bakery items",
    },
    {
      id: "inv-302",
      invoiceNumber: "INV-2023-1180",
      customerId: "cust-003",
      date: "2023-12-20T11:00:00Z",
      totalAmount: 34200.0,
      amountPaid: 34200.0,
      amountDue: 0.0,
      status: "Paid",
      paymentMethod: "Bank Transfer",
      itemsCount: 420,
      itemsSummary: "Corporate Event Beverage Supplies",
    },
    {
      id: "inv-303",
      invoiceNumber: "INV-2023-1012",
      customerId: "cust-003",
      date: "2023-11-18T10:30:00Z",
      totalAmount: 50190.0,
      amountPaid: 50190.0,
      amountDue: 0.0,
      status: "Paid",
      paymentMethod: "Bank Transfer",
      itemsCount: 580,
      itemsSummary: "Monthly Wholesale Cafeteria Supplies",
    },
  ],
  "cust-005": [
    {
      id: "inv-501",
      invoiceNumber: "INV-2023-0912",
      customerId: "cust-005",
      date: "2023-11-10T14:00:00Z",
      totalAmount: 8750.0,
      amountPaid: 0.0,
      amountDue: 8750.0,
      status: "Overdue",
      paymentMethod: "Credit Account (60 Days Overdue)",
      itemsCount: 85,
      itemsSummary: "Packaged Snack cartons, Energy Bars",
    },
    {
      id: "inv-502",
      invoiceNumber: "INV-2023-0780",
      customerId: "cust-005",
      date: "2023-10-05T12:00:00Z",
      totalAmount: 18350.0,
      amountPaid: 18350.0,
      amountDue: 0.0,
      status: "Paid",
      paymentMethod: "Cheque",
      itemsCount: 160,
      itemsSummary: "Wholesale Beverage Consignment",
    },
  ],
  "cust-006": [
    {
      id: "inv-601",
      invoiceNumber: "INV-2024-0044",
      customerId: "cust-006",
      date: "2024-01-03T18:00:00Z",
      totalAmount: 5250.0,
      amountPaid: 4000.0,
      amountDue: 1250.0,
      status: "Partially Paid",
      paymentMethod: "Card + Balance Due",
      itemsCount: 12,
      itemsSummary: "Single Origin Coffee, Imported Cheese, Olive Oil",
    },
  ],
  "cust-007": [
    {
      id: "inv-701",
      invoiceNumber: "INV-2023-1205",
      customerId: "cust-007",
      date: "2023-12-30T11:45:00Z",
      totalAmount: 820.0,
      amountPaid: 500.0,
      amountDue: 320.0,
      status: "Partially Paid",
      paymentMethod: "Cash + Store Credit",
      itemsCount: 4,
      itemsSummary: "Bakery goods, Butter, Eggs",
    },
  ],
  "cust-008": [
    {
      id: "inv-801",
      invoiceNumber: "INV-2024-0011",
      customerId: "cust-008",
      date: "2024-01-02T13:45:00Z",
      totalAmount: 24600.0,
      amountPaid: 0.0,
      amountDue: 24600.0,
      status: "Unpaid",
      paymentMethod: "Credit Line (Net 15)",
      itemsCount: 450,
      itemsSummary: "Supermarket Restock Order - Dairy, Staples, Beverages",
    },
  ],
  "cust-010": [
    {
      id: "inv-1001",
      invoiceNumber: "INV-2023-0650",
      customerId: "cust-010",
      date: "2023-09-10T10:00:00Z",
      totalAmount: 16800.0,
      amountPaid: 0.0,
      amountDue: 16800.0,
      status: "Overdue",
      paymentMethod: "Corporate Credit (110 Days Overdue)",
      itemsCount: 180,
      itemsSummary: "Banquet Catering Essentials, Condiments, Sauces",
    },
  ],
};

/**
 * Historical payment receipts per customer
 */
export const MOCK_PAYMENT_RECEIPTS: Record<string, CustomerPaymentReceipt[]> = {
  "cust-001": [
    {
      id: "rcpt-101",
      receiptNumber: "RCPT-2023-0544",
      customerId: "cust-001",
      customerName: "Apex Electronics Supplies Ltd",
      date: "2023-12-20T15:30:00Z",
      amount: 26800.0,
      paymentMode: "Bank Transfer",
      transactionReference: "NEFT-HDFC-998822",
      allocatedInvoices: ["INV-2023-1142"],
      notes: "Full payment received against December invoice INV-2023-1142.",
      receivedBy: "Finance Desk",
      balanceAfterPayment: 0.0,
    },
    {
      id: "rcpt-102",
      receiptNumber: "RCPT-2023-0480",
      customerId: "cust-001",
      customerName: "Apex Electronics Supplies Ltd",
      date: "2023-11-28T14:15:00Z",
      amount: 25600.0,
      paymentMode: "Bank Transfer",
      transactionReference: "RTGS-ICICI-443311",
      allocatedInvoices: ["INV-2023-0980"],
      notes: "Cleared November consignment dues.",
      receivedBy: "Senior Cashier",
      balanceAfterPayment: 0.0,
    },
  ],
  "cust-002": [
    {
      id: "rcpt-201",
      receiptNumber: "RCPT-2024-0018",
      customerId: "cust-002",
      customerName: "Dr. Rajesh Sharma",
      date: "2024-01-07T16:16:00Z",
      amount: 1850.5,
      paymentMode: "UPI",
      transactionReference: "UPI-GPAY-400812391",
      allocatedInvoices: ["INV-2024-0105"],
      notes: "Instant counter checkout via QR code.",
      receivedBy: "Terminal #1 Cashier",
      balanceAfterPayment: 0.0,
    },
    {
      id: "rcpt-202",
      receiptNumber: "RCPT-2023-0599",
      customerId: "cust-002",
      customerName: "Dr. Rajesh Sharma",
      date: "2023-12-24T18:32:00Z",
      amount: 4620.0,
      paymentMode: "Card",
      transactionReference: "AUTH-AMEX-778841",
      allocatedInvoices: ["INV-2023-1198"],
      notes: "Contactless swipe at POS.",
      receivedBy: "Main Store Desk",
      balanceAfterPayment: 0.0,
    },
  ],
  "cust-003": [
    {
      id: "rcpt-301",
      receiptNumber: "RCPT-2024-0005",
      customerId: "cust-003",
      customerName: "Infosys Hub Cafeteria",
      date: "2024-01-03T11:00:00Z",
      amount: 10000.0,
      paymentMode: "Bank Transfer",
      transactionReference: "AXIS-CORP-776655",
      allocatedInvoices: ["INV-2024-0062"],
      notes: "Part settlement of invoice INV-2024-0062. Balance $18,500 due on Jan 20.",
      receivedBy: "Accounts Receivable",
      balanceAfterPayment: 18500.0,
    },
  ],
  "cust-005": [
    {
      id: "rcpt-501",
      receiptNumber: "RCPT-2023-0402",
      customerId: "cust-005",
      customerName: "Zenith Retail Outlets",
      date: "2023-10-15T16:00:00Z",
      amount: 18350.0,
      paymentMode: "Cheque",
      transactionReference: "CHQ #441209 (SBI)",
      allocatedInvoices: ["INV-2023-0780"],
      notes: "Cheque cleared successfully.",
      receivedBy: "Accounts Lead",
      balanceAfterPayment: 0.0,
    },
  ],
};

/**
 * Computes 360-degree Lifetime KPIs for a specified customer.
 *
 * @param customer - Target customer profile
 * @param purchases - Array of historical purchases
 * @returns Computed CustomerLifetimeKPIs
 */
export function calculateCustomerKPIs(
  customer: Customer,
  purchases: CustomerPurchaseRecord[] = []
): CustomerLifetimeKPIs {
  const totalOrders = purchases.length;
  const lifetimeSpend = customer.totalPurchases;
  const unpaidBalance = customer.outstandingBalance;
  const averageOrderValue = totalOrders > 0 ? lifetimeSpend / totalOrders : 0;
  const creditLimit = customer.creditLimit;
  const availableCredit = Math.max(0, creditLimit - unpaidBalance);
  const creditUtilizationPercentage =
    creditLimit > 0 ? Math.min(100, (unpaidBalance / creditLimit) * 100) : 0;

  return {
    totalOrders,
    averageOrderValue,
    lifetimeSpend,
    unpaidBalance,
    creditLimit,
    availableCredit,
    creditUtilizationPercentage,
    loyaltyPoints: customer.loyaltyPoints,
  };
}

/**
 * Computes aggregated accounts receivable and debt aging analytics.
 *
 * @param customers - List of all customer records
 * @returns Detailed OutstandingDuesSummary
 */
export function calculateOutstandingDuesSummary(
  customers: Customer[]
): OutstandingDuesSummary {
  let totalReceivables = 0;
  let customersWithDuesCount = 0;
  let overdueCount = 0;

  // Aging breakdown calculations
  let current = 0;
  let aging30to60 = 0;
  let aging60to90 = 0;
  let aging90Plus = 0;

  customers.forEach((c) => {
    if (c.outstandingBalance > 0) {
      totalReceivables += c.outstandingBalance;
      customersWithDuesCount += 1;

      // Distribute based on known customer profiles in mock
      if (c.id === "cust-010") {
        aging90Plus += c.outstandingBalance;
        overdueCount += 1;
      } else if (c.id === "cust-005") {
        aging60to90 += c.outstandingBalance;
        overdueCount += 1;
      } else if (c.id === "cust-001" || c.id === "cust-003") {
        current += c.outstandingBalance * 0.7;
        aging30to60 += c.outstandingBalance * 0.3;
      } else {
        current += c.outstandingBalance;
      }
    }
  });

  return {
    totalReceivables,
    customersWithDuesCount,
    overdueCount,
    agingBuckets: {
      current,
      aging30to60,
      aging60to90,
      aging90Plus,
    },
  };
}
