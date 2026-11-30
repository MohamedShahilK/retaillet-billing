/**
 * @fileoverview Application Navigation Structure
 * @module constants/navigation
 */

import { NavGroup } from "@/types/dashboard";

/**
 * Sidebar Navigation Structure
 */
export const DEFAULT_NAV_GROUPS: NavGroup[] = [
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
