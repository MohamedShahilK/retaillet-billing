/**
 * @fileoverview Application Navigation Structure
 * @module constants/navigation
 */

import { NavGroup } from "@/types/dashboard";

/**
 * Sidebar Navigation Structure
 * Every link maps to an active Next.js App Router page.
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
    ],
  },
  {
    groupTitle: "Sales & Billing",
    items: [
      { label: "Billing Terminal", href: "/billing", iconName: "Receipt" },
      { label: "Sales & Orders", href: "/sales", iconName: "ShoppingBag" },
      { label: "New Order", href: "/orders/new", iconName: "PlusSquare" },
      { label: "Invoices Ledger", href: "/invoices", iconName: "FileText" },
    ],
  },
  {
    groupTitle: "Inventory & Stock",
    items: [
      { label: "Products", href: "/inventory/products", iconName: "Box" },
      { label: "Categories, Brands & Tax", href: "/inventory/taxonomies", iconName: "Layers" },
      { label: "Stock Ledger", href: "/inventory/stock-ledger", iconName: "Boxes" },
      { label: "Stock Adjustments", href: "/inventory/adjustments", iconName: "SlidersHorizontal" },
      { label: "Low Stocks", href: "/inventory/low-stock", iconName: "TrendingDown" },
    ],
  },
  {
    groupTitle: "Parties",
    items: [
      { label: "Customers", href: "/customers", iconName: "Users" },
      { label: "Suppliers", href: "/suppliers", iconName: "Truck" },
    ],
  },
  {
    groupTitle: "Settings",
    items: [
      { label: "Theme Settings", href: "/settings/theme", iconName: "Sliders" },
    ],
  },
];
