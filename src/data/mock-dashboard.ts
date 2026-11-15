/**
 * @fileoverview Mock data store replicating the Retaillet enterprise dashboard
 * @module data/mock-dashboard
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI Standards v1.1 (STANDARDS.md)
 * - Exact values and schema matching the Retaillet reference design
 *
 * @author Senior Development Team
 */

import {
  PrimaryMetricCard,
  SecondaryMetricCard,
  MonthlySalesPurchase,
  OverallInformation,
  CustomerOverviewData,
  LowStockAlertItem,
  NavGroup,
} from "@/types/dashboard";

/**
 * Top high-contrast colored KPI summary cards
 */
export const MOCK_PRIMARY_METRICS: PrimaryMetricCard[] = [
  {
    id: "total-sales",
    title: "Total Sales",
    value: "$48,988,078",
    trend: "+22%",
    trendDirection: "up",
    iconName: "FileText",
    bgColor: "bg-[#F97316]", // Vibrant Retaillet Orange
    accentColor: "bg-white/20 text-white",
  },
  {
    id: "total-sales-return",
    title: "Total Sales Return",
    value: "$16,478,145",
    trend: "-22%",
    trendDirection: "down",
    iconName: "RefreshCw",
    bgColor: "bg-[#1E293B]", // Deep Slate Navy
    accentColor: "bg-white/20 text-white",
  },
  {
    id: "total-purchase",
    title: "Total Purchase",
    value: "$24,145,789",
    trend: "+22%",
    trendDirection: "up",
    iconName: "Gift",
    bgColor: "bg-[#0D9488]", // Emerald Teal
    accentColor: "bg-white/20 text-white",
  },
  {
    id: "total-purchase-return",
    title: "Total Purchase Return",
    value: "$18,458,747",
    trend: "+22%",
    trendDirection: "up",
    iconName: "Shield",
    bgColor: "bg-[#2563EB]", // Royal Blue
    accentColor: "bg-white/20 text-white",
  },
];

/**
 * Secondary White KPI metric cards with trends and direct links
 */
export const MOCK_SECONDARY_METRICS: SecondaryMetricCard[] = [
  {
    id: "profit",
    title: "Profit",
    value: "$8,458,798",
    changeText: "+35% vs Last Month",
    trendDirection: "up",
    iconName: "Layers",
    iconBgColor: "bg-emerald-50",
    iconColor: "text-emerald-500",
    linkText: "View All",
  },
  {
    id: "invoice-due",
    title: "Invoice Due",
    value: "$48,988.78",
    changeText: "-19% vs Last Month",
    trendDirection: "down",
    iconName: "Clock",
    iconBgColor: "bg-teal-50",
    iconColor: "text-teal-500",
    linkText: "View All",
  },
  {
    id: "total-expenses",
    title: "Total Expenses",
    value: "$8,980,097",
    changeText: "+41% vs Last Month",
    trendDirection: "up",
    iconName: "Crosshair",
    iconBgColor: "bg-orange-50",
    iconColor: "text-orange-500",
    linkText: "View All",
  },
  {
    id: "total-payment-returns",
    title: "Total Payment Returns",
    value: "$78,458,798",
    changeText: "-20% vs Last Month",
    trendDirection: "down",
    iconName: "Hash",
    iconBgColor: "bg-purple-50",
    iconColor: "text-purple-500",
    linkText: "View All",
  },
];

/**
 * Low stock notification banner item
 */
export const MOCK_LOW_STOCK_ALERT: LowStockAlertItem = {
  id: "alert-iphone-15",
  productName: "Apple Iphone 15",
  currentStock: 4,
  threshold: 5,
};

/**
 * 12-Month Sales & Purchase analytical chart series
 */
export const MOCK_SALES_PURCHASE_DATA: MonthlySalesPurchase[] = [
  { month: "Jan", purchases: 48, sales: 24 },
  { month: "Feb", purchases: 52, sales: 30 },
  { month: "Mar", purchases: 36, sales: 22 },
  { month: "Apr", purchases: 44, sales: 28 },
  { month: "May", purchases: 50, sales: 35 },
  { month: "Jun", purchases: 26, sales: 18 },
  { month: "July", purchases: 32, sales: 22 },
  { month: "Aug", purchases: 38, sales: 26 },
  { month: "Sep", purchases: 55, sales: 42 },
  { month: "Oct", purchases: 40, sales: 12 },
  { month: "Nov", purchases: 46, sales: 32 },
  { month: "Dec", purchases: 36, sales: 16 },
];

/**
 * High-level counts for suppliers, customers, and orders
 */
export const MOCK_OVERALL_INFO: OverallInformation = {
  suppliers: 6987,
  customers: 4896,
  orders: 487,
};

/**
 * Customer retention breakdown
 */
export const MOCK_CUSTOMER_OVERVIEW: CustomerOverviewData = {
  firstTimeCount: "5.5K",
  firstTimeTrend: "25%",
  returningCount: "3.5K",
  returningTrend: "21%",
  firstTimePercent: 65,
  returningPercent: 45,
};

/**
 * Sidebar Navigation Structure
 * - Streamlined inventory menu focusing on core catalog and audit views.
 */
export const MOCK_NAV_GROUPS: NavGroup[] = [
  {
    groupTitle: "Main",
    items: [
      {
        label: "Dashboard",
        href: "/",
        iconName: "LayoutDashboard",
      },
      {
        label: "Super Admin",
        href: "/admin",
        iconName: "UserCheck",
        isExpandable: true,
      },
    ],
  },
  {
    groupTitle: "Sales & Invoicing",
    items: [
      { label: "Sales & Orders", href: "/sales", iconName: "ShoppingBag" },
      { label: "Billing Terminal", href: "/billing", iconName: "Receipt" },
      { label: "Invoices Ledger", href: "/invoices", iconName: "FileText" },
    ],
  },
  {
    groupTitle: "Inventory",
    items: [
      { label: "Products", href: "/inventory/products", iconName: "Box" },
      { label: "Low Stocks", href: "/inventory/low-stock", iconName: "TrendingDown" },
      { label: "Category", href: "/inventory/category", iconName: "Layers" },
      { label: "Brands", href: "/inventory/brands", iconName: "Award" },
      { label: "Units", href: "/inventory/units", iconName: "Scale" },
      { label: "Variant Attributes", href: "/inventory/variants", iconName: "Sliders" },
      { label: "Warranties", href: "/inventory/warranties", iconName: "ShieldCheck" },
    ],
  },
  {
    groupTitle: "People",
    items: [
      { label: "Customers", href: "/customers", iconName: "Users" },
    ],
  },
  {
    groupTitle: "Stock",
    items: [
      { label: "Stock Ledger", href: "/inventory/stock-ledger", iconName: "Boxes" },
      { label: "Stock Adjustments", href: "/inventory/adjustments", iconName: "SlidersHorizontal" },
      { label: "Low Stocks Hub", href: "/inventory/low-stock", iconName: "TrendingDown" },
    ],
  },
  {
    groupTitle: "Procurement",
    items: [
      { label: "Suppliers", href: "/suppliers", iconName: "Truck" },
    ],
  },
];
