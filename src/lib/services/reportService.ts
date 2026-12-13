import { getSales } from "./salesService";
import { getPurchases } from "./purchaseService";
import { getExpenses } from "./expenseService";
import { getProducts, getLowStockProducts } from "./productService";
import { getCustomers } from "./customerService";
import { getSuppliers } from "./supplierService";
import { getOrders } from "./orderService";

export interface DashboardSummary {
  totalSales: number;
  totalPurchases: number;
  totalExpenses: number;
  gstCollected: number;
  gstPaid: number;
  grossProfit: number;
  netProfit: number;
  totalProducts: number;
  lowStockCount: number;
  totalCustomers: number;
  totalSuppliers: number;
  pendingOrders: number;
  outstandingCustomerDues: number;
  outstandingSupplierPayables: number;
}

export async function getDashboardSummary(): Promise<DashboardSummary> {
  const [
    sales,
    purchases,
    expenses,
    products,
    lowStock,
    customers,
    suppliers,
    orders,
  ] = await Promise.all([
    getSales(),
    getPurchases(),
    getExpenses(),
    getProducts(),
    getLowStockProducts(),
    getCustomers(),
    getSuppliers(),
    getOrders(),
  ]);

  const completedSales = sales.filter((s) => s.status === "COMPLETED");
  const activeUnconvertedOrders = orders.filter(
    (o) => o.status !== "CANCELLED" && !o.convertedSaleId
  );

  const salesRevenue = completedSales.reduce(
    (sum, s) => sum + (s.taxableTotal || 0),
    0
  );
  const ordersRevenue = activeUnconvertedOrders.reduce(
    (sum, o) => sum + (o.totalAmount || 0),
    0
  );
  const totalSales = salesRevenue + ordersRevenue;
  const gstCollected = completedSales.reduce((sum, s) => sum + (s.gstTotal || 0), 0);

  const totalPurchases = purchases.reduce((sum, p) => sum + (p.subtotal || 0), 0);
  const gstPaid = purchases.reduce((sum, p) => sum + (p.gstTotal || 0), 0);

  const totalExpenses = expenses.reduce((sum, e) => sum + (e.amount || 0), 0);

  // COGS approximation using product costPrice/purchasePrice * quantity sold
  const productCostMap = new Map(
    products.map((p) => {
      const rec = p as unknown as Record<string, unknown>;
      return [p.id, Number(rec.costPrice ?? rec.purchasePrice ?? 0)];
    })
  );
  let cogs = 0;
  for (const sale of completedSales) {
    for (const item of sale.items) {
      cogs += (productCostMap.get(item.productId) ?? 0) * item.quantity;
    }
  }
  for (const ord of activeUnconvertedOrders) {
    for (const item of ord.items || []) {
      cogs += (productCostMap.get(item.productId) ?? 0) * item.quantity;
    }
  }

  const grossProfit = totalSales - cogs;
  const netProfit = grossProfit - totalExpenses;

  const pendingOrders = orders.filter((o) => o.status === "PENDING").length;
  const outstandingCustomerDues = customers.reduce(
    (sum, c) => sum + (c.outstandingBalance || 0),
    0
  );
  const outstandingSupplierPayables = suppliers.reduce(
    (sum, s) => sum + (s.outstandingPayable || 0),
    0
  );

  return {
    totalSales,
    totalPurchases,
    totalExpenses,
    gstCollected,
    gstPaid,
    grossProfit,
    netProfit,
    totalProducts: products.length,
    lowStockCount: lowStock.length,
    totalCustomers: customers.length,
    totalSuppliers: suppliers.length,
    pendingOrders,
    outstandingCustomerDues,
    outstandingSupplierPayables,
  };
}
