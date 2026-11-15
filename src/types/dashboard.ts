/**
 * @fileoverview Domain Types & Interfaces for Retaillet Dashboard & POS
 * @module types/dashboard
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI Standards v1.0 (STANDARDS.md)
 * - Strict typing for all financial metrics, chart data, and navigation models
 *
 * @author Senior Development Team
 */

/**
 * Primary Colored KPI Metric Card Data Model
 */
export interface PrimaryMetricCard {
  id: string;
  title: string;
  value: string;
  trend: string;
  trendDirection: "up" | "down";
  iconName: "FileText" | "RefreshCw" | "Gift" | "Shield";
  bgColor: string; // Tailwind class
  accentColor: string;
}

/**
 * Secondary Metric Card Data Model
 */
export interface SecondaryMetricCard {
  id: string;
  title: string;
  value: string;
  changeText: string;
  trendDirection: "up" | "down";
  iconName: "Layers" | "Clock" | "Crosshair" | "Hash";
  iconBgColor: string;
  iconColor: string;
  linkText: string;
}

/**
 * Monthly data item for Sales & Purchase Bar Chart
 */
export interface MonthlySalesPurchase {
  month: string;
  purchases: number; // in thousands or raw
  sales: number;     // in thousands or raw
}

/**
 * Overall Information Statistics
 */
export interface OverallInformation {
  suppliers: number;
  customers: number;
  orders: number;
}

/**
 * Customer Retention Analytics
 */
export interface CustomerOverviewData {
  firstTimeCount: string;
  firstTimeTrend: string;
  returningCount: string;
  returningTrend: string;
  firstTimePercent: number; // 0 - 100 for SVG ring
  returningPercent: number; // 0 - 100 for SVG ring
}

/**
 * Inventory Low Stock Alert Item
 */
export interface LowStockAlertItem {
  id: string;
  productName: string;
  currentStock: number;
  threshold: number;
}

/**
 * Navigation Item Definition
 */
export interface NavItem {
  label: string;
  href: string;
  iconName: string;
  badge?: string | number;
  isExpandable?: boolean;
  children?: NavItem[];
}

/**
 * Navigation Group Definition
 */
export interface NavGroup {
  groupTitle: string;
  items: NavItem[];
}
