/**
 * @fileoverview Main Sales & Order Management Dashboard Page
 * @module app/sales/page
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI Standards v1.2.0 (STANDARDS.md)
 * - Complete Sales & Order Management lifecycle:
 *   * Pending (Booked, awaiting dispatch or payment)
 *   * Completed (Fulfilled and converted to paid invoice)
 *   * Cancelled (Automated stock ledger reversal)
 *   * Returned (Sales return with refund or store credit)
 * - Features One-Click "Convert Order to Invoice", visual order fulfillment stepper,
 *   new order placement modal, sales return dialog, and sales analytics.
 *
 * @author Senior Development Team
 */

"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  getOrders,
  convertOrderToSale,
  updateOrderStatus,
} from "@/lib/services/orderService";
import { createSalesReturn, getReturns, type ReturnRecord } from "@/lib/services/returnService";
import { generateInvoicePdf, generateReturnBillPdf } from "@/lib/pdf/generateInvoicePdf";
import { DEFAULT_BUSINESS_PROFILE } from "@/lib/gst";
import type { Invoice } from "@/types/billing-management";
import {
  Plus,
  ShoppingBag,
  FileCheck,
  RotateCcw,
  Clock,
  TrendingUp,
  Download,
  Filter,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  BarChart3,
  ListFilter,
} from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Sidebar } from "@/components/layout/Sidebar";
import { QuickPosModal } from "@/components/pos/QuickPosModal";
import { CommandPaletteModal } from "@/components/dashboard/CommandPaletteModal";
import { OrderListTable } from "@/components/sales/OrderListTable";
import { NewOrderModal } from "@/components/sales/NewOrderModal";
import { OrderDetailDrawer } from "@/components/sales/OrderDetailDrawer";
import { SalesReturnModal } from "@/components/sales/SalesReturnModal";
import { CancelOrderModal } from "@/components/sales/CancelOrderModal";
import { SalesAnalyticsView } from "@/components/sales/SalesAnalyticsView";
import { ServerOfflineView } from "@/components/common/ServerOfflineView";
import { useSystemHealth } from "@/context/SystemHealthContext";
import {
  Order,
  SalesReturn,
  SalesMetrics,
  FulfillmentStage,
} from "@/types/sales-management";
import { formatCurrency, cn } from "@/lib/utils";

const INITIAL_SALES_METRICS: SalesMetrics = {
  totalSalesVolume: 0,
  totalOrdersCount: 0,
  pendingOrdersCount: 0,
  completedOrdersCount: 0,
  cancelledOrdersCount: 0,
  returnedOrdersCount: 0,
  totalReturnsAmount: 0,
  averageOrderValue: 0,
  orderToInvoiceConversionRate: 0,
  topSellingCategories: [],
  recentTrend: [],
};

export default function SalesManagementPage() {
  const router = useRouter();
  const { isFullyConnected } = useSystemHealth();
  // --- 1. Layout State ---
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isOpenMobile, setIsOpenMobile] = useState(false);
  const [isPosOpen, setIsPosOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);

  // --- 2. Primary Tab Navigation ---
  // "table" view with sub-tabs, or "analytics" view
  const [activeMainView, setActiveMainView] = useState<"orders" | "analytics">("orders");
  const [activeTableTab, setActiveTableTab] = useState<
    "all" | "pending" | "completed" | "cancelled" | "returns"
  >("all");

  // --- 3. Core Domain State ---
  const [orders, setOrders] = useState<Order[]>([]);
  const [returns, setReturns] = useState<SalesReturn[]>([]);
  const [firestoreReturns, setFirestoreReturns] = useState<ReturnRecord[]>([]);
  const [metrics, setMetrics] = useState<SalesMetrics>(INITIAL_SALES_METRICS);

  // --- 4. Interactive Modals State ---
  const [isNewOrderModalOpen, setIsNewOrderModalOpen] = useState(false);
  const [selectedOrderForDrawer, setSelectedOrderForDrawer] = useState<Order | null>(null);
  const [orderForReturn, setOrderForReturn] = useState<Order | null>(null);
  const [orderForCancel, setOrderForCancel] = useState<Order | null>(null);

  // --- 5. Notifications / Banner State ---
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const loadOrders = useCallback(async () => {
    try {
      const [list, rets] = await Promise.all([getOrders(), getReturns()]);
      setFirestoreReturns(rets.filter((r) => r.returnType === "SALES_RETURN"));
      const mapped: Order[] = list.map((o) => {
        const raw = o as unknown as Record<string, unknown>;
        const mappedStatus: Order["status"] =
          o.status === "COMPLETED"
            ? "completed"
            : o.status === "CANCELLED"
            ? "cancelled"
            : "pending";
        const createdAtStr =
          raw.createdAt &&
          typeof (raw.createdAt as { toDate?: () => Date }).toDate === "function"
            ? (raw.createdAt as { toDate: () => Date }).toDate().toISOString()
            : new Date().toISOString();

        const mappedItems = (o.items || []).map((it, idx) => {
          const sub = it.unitPrice * it.quantity;
          const taxAmt = (sub * (it.gstRate || 0)) / 100;
          const disc = it.discountAmount || 0;
          const tot = sub + taxAmt - disc;
          return {
            id: `${o.id}-${idx}`,
            productId: it.productId,
            name: it.productName,
            productName: it.productName,
            sku: it.sku || "",
            category: "General",
            unitPrice: it.unitPrice,
            quantity: it.quantity,
            reservedStock: o.status === "PENDING" ? it.quantity : 0,
            stockStatus: (o.status === "CANCELLED" ? "restocked" : "reserved") as
              | "reserved"
              | "restocked",
            taxRate: it.gstRate || 0,
            taxAmount: taxAmt,
            discount: disc,
            subtotal: sub,
            total: tot,
            lineTotal: tot,
          };
        });

        const computedSubtotal = mappedItems.reduce((s, it) => s + it.subtotal, 0);
        const computedTaxTotal = mappedItems.reduce((s, it) => s + it.taxAmount, 0);
        const computedDiscountTotal = mappedItems.reduce((s, it) => s + it.discount, 0);
        const computedTotal = mappedItems.reduce((s, it) => s + it.total, 0) || o.totalAmount || 0;

        return {
          id: o.id,
          orderNumber: `ORD-${o.id.slice(0, 6).toUpperCase()}`,
          orderType: "walk_in",
          status: mappedStatus,
          customer: {
            id: o.customerId || "walk-in",
            name: o.customerName || "Walk-in Customer",
            email: "",
            phone: String(raw.customerPhone || ""),
            customerType: "retail",
          },
          items: mappedItems,
          subtotal: computedSubtotal,
          taxTotal: computedTaxTotal,
          discountTotal: computedDiscountTotal,
          shippingFee: 0,
          totalAmount: computedTotal,
          depositPaid: 0,
          depositAmount: 0,
          balanceDue: o.status === "COMPLETED" ? 0 : computedTotal,
          paymentStatus: o.status === "COMPLETED" ? "paid" : "unpaid",
          paymentMethod: "cash",
          shippingMethod: "store_pickup",
          deliveryDate: raw.deliveryDate ? String(raw.deliveryDate) : undefined,
          orderDate: createdAtStr,
          shippingAddress: String(raw.customerAddress || ""),
          notes: o.notes || "",
          invoiceNumber: o.convertedSaleId
            ? `INV-${o.convertedSaleId.slice(0, 6).toUpperCase()}`
            : undefined,
          trackingSteps: [
            {
              stage: "placed",
              label: "Order Placed",
              completed: true,
              current: o.status === "PENDING",
            },
            {
              stage: "delivered",
              label: "Completed",
              completed: o.status === "COMPLETED",
              current: o.status === "COMPLETED",
            },
          ],
          createdAt: createdAtStr,
          updatedAt: createdAtStr,
        };
      });

      setOrders(mapped);

      const pendingCount = mapped.filter((m) => m.status === "pending").length;
      const completed = mapped.filter((m) => m.status === "completed");
      const totalRevenue = mapped
        .filter((m) => m.status !== "cancelled")
        .reduce((s, m) => s + m.totalAmount, 0);

      setMetrics({
        ...INITIAL_SALES_METRICS,
        totalSalesVolume: totalRevenue,
        totalOrdersCount: mapped.length,
        pendingOrdersCount: pendingCount,
        completedOrdersCount: completed.length,
        cancelledOrdersCount: mapped.filter((m) => m.status === "cancelled").length,
        averageOrderValue: mapped.length > 0 ? totalRevenue / mapped.length : 0,
      });
    } catch (err) {
      console.warn("Failed to load orders:", err);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  // --- 6. Business Action Handlers ---

  /**
   * One-Click Convert Order to Invoice
   * Transitions pending order directly into completed invoice without re-typing.
   */
  const handleConvertToInvoice = useCallback(async (orderId: string) => {
    const target = orders.find((o) => o.id === orderId);
    if (!target) return;
    try {
      const sale = await convertOrderToSale({
        orderId,
        paymentMethod: "CASH",
        amountPaid: target.totalAmount,
      });
      await loadOrders();
      setSelectedOrderForDrawer(null);
      showToast(`Order converted to official tax invoice #${sale.invoiceNumber}`);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Failed to convert order");
    }
  }, [orders, loadOrders]);

  /**
   * Advance Fulfillment Tracking Stepper
   */
  const handleAdvanceFulfillment = useCallback((orderId: string, nextStage: FulfillmentStage) => {
    setOrders((prev) =>
      prev.map((order) => {
        if (order.id !== orderId) return order;

        const updatedSteps = order.trackingSteps.map((step) => {
          if (step.stage === nextStage) {
            return {
              ...step,
              completed: true,
              current: false,
              timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
            };
          }
          return step;
        });

        // Set next step as current
        const nextIndex = updatedSteps.findIndex((s) => !s.completed);
        if (nextIndex >= 0) {
          updatedSteps[nextIndex].current = true;
        }

        const newStatus =
          nextStage === "delivered"
            ? "completed"
            : nextStage === "dispatched"
            ? "dispatched"
            : nextStage === "packed"
            ? "packed"
            : "processing";

        return {
          ...order,
          status: newStatus,
          trackingSteps: updatedSteps,
          updatedAt: new Date().toISOString(),
        };
      })
    );

    setSelectedOrderForDrawer((prev) => {
      if (prev && prev.id === orderId) {
        const updatedSteps = prev.trackingSteps.map((step) => {
          if (step.stage === nextStage) {
            return {
              ...step,
              completed: true,
              current: false,
              timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
            };
          }
          return step;
        });
        return { ...prev, trackingSteps: updatedSteps };
      }
      return prev;
    });

    showToast(`Fulfillment stage advanced to "${nextStage.replace("_", " ")}"`);
  }, []);

  /**
   * Order Cancellation with Automated Stock Reversal
   */
  const handleConfirmCancel = useCallback(
    async (orderId: string, _reason: string, _refundDeposit: boolean) => {
      try {
        await updateOrderStatus(orderId, "CANCELLED");
        await loadOrders();
        setSelectedOrderForDrawer(null);
        showToast("Order cancelled in Firestore & product stock restored.");
      } catch (err: unknown) {
        showToast(err instanceof Error ? err.message : "Failed to cancel order");
      } finally {
        setOrderForCancel(null);
      }
    },
    [loadOrders]
  );

  const handleDownloadOrderBill = useCallback((order: Order) => {
    const invoice: Invoice = {
      id: order.id,
      invoiceNumber: order.invoiceNumber || order.orderNumber,
      invoiceDate: order.orderDate.split("T")[0],
      dueDate: order.orderDate.split("T")[0],
      invoiceType: "TAX_INVOICE",
      status: "PAID",
      business: DEFAULT_BUSINESS_PROFILE,
      customer: {
        id: order.customer.id,
        name: order.customer.name,
        mobile: order.customer.phone || "",
        billingAddress: order.shippingAddress || "",
        city: "",
        state: DEFAULT_BUSINESS_PROFILE.state,
        stateCode: DEFAULT_BUSINESS_PROFILE.stateCode,
        pincode: "",
        creditBalance: 0,
      },
      placeOfSupply: DEFAULT_BUSINESS_PROFILE.state,
      placeOfSupplyCode: DEFAULT_BUSINESS_PROFILE.stateCode,
      reverseCharge: false,
      items: order.items.map((it) => ({
        id: it.id,
        productId: it.productId,
        name: it.name,
        sku: it.sku || "",
        hsnCode: "",
        quantity: it.quantity,
        unit: "qty",
        unitPrice: it.unitPrice,
        mrp: it.unitPrice,
        discountType: "flat",
        discountValue: it.discount,
        discountAmount: it.discount,
        taxableAmount: it.subtotal,
        taxRate: it.taxRate as Invoice["items"][number]["taxRate"],
        cgstRate: it.taxRate / 2,
        cgstAmount: it.taxAmount / 2,
        sgstRate: it.taxRate / 2,
        sgstAmount: it.taxAmount - it.taxAmount / 2,
        igstRate: 0,
        igstAmount: 0,
        taxAmount: it.taxAmount,
        totalAmount: it.total,
        availableStock: 0,
      })),
      subtotal: order.subtotal,
      itemDiscountTotal: order.discountTotal,
      billDiscountType: "flat",
      billDiscountValue: 0,
      billDiscountAmount: 0,
      totalDiscount: order.discountTotal,
      taxableAmount: order.subtotal,
      cgstTotal: order.taxTotal / 2,
      sgstTotal: order.taxTotal - order.taxTotal / 2,
      igstTotal: 0,
      totalTax: order.taxTotal,
      roundOff: 0,
      grandTotal: order.totalAmount,
      amountPaid: order.totalAmount,
      balanceDue: 0,
      hsnBreakdown: [],
      payments: [],
      cashierName: "Retaillet Store",
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
    };
    generateInvoicePdf(invoice);
  }, []);

  /**
   * Process Sales Return (Firestore + Stock Restore + Return Bill PDF)
   */
  const handleReturnProcessed = useCallback(async (salesReturn: SalesReturn) => {
    try {
      const created = await createSalesReturn({
        saleId: salesReturn.orderId,
        invoiceNumber: salesReturn.orderNumber,
        customerId: null,
        customerName: salesReturn.customer?.name || "Walk-in Customer",
        items: salesReturn.items.map((it) => {
          const raw = it as unknown as Record<string, unknown>;
          return {
            productId: it.productId,
            productName: String(raw.name || raw.productName || it.productId),
            quantity: Number(
              it.quantityReturned ?? raw.quantity ?? raw.returnedQty ?? 1
            ),
            unitPrice: it.unitPrice,
            gstRate: 0,
          };
        }),
        explanation: salesReturn.notes || salesReturn.items[0]?.reason || "Customer return",
      });

      generateReturnBillPdf(created);
      setReturns((prev) => [salesReturn, ...prev]);
      await loadOrders();
      showToast(`Return Bill #${created.returnNumber} saved & PDF downloaded`);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Failed to process return");
    }
  }, [loadOrders]);

  /**
   * New Order Created
   */
  const handleOrderCreated = useCallback((newOrder: Order) => {
    setOrders((prev) => [newOrder, ...prev]);

    // Update metrics
    setMetrics((prev) => ({
      ...prev,
      totalOrdersCount: prev.totalOrdersCount + 1,
      pendingOrdersCount: prev.pendingOrdersCount + 1,
      totalSalesVolume: prev.totalSalesVolume + newOrder.totalAmount,
    }));

    showToast(`Order #${newOrder.orderNumber} successfully booked and stock reserved.`);
  }, []);

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 selection:bg-orange-500 selection:text-white">
      {/* Toast Notification Banner */}
      {toastMessage && (
        <div className="fixed top-20 right-6 z-50 flex items-center gap-2 px-4 py-3 bg-slate-900 text-white rounded-xl shadow-xl border border-slate-700 text-xs font-semibold animate-in fade-in slide-in-from-top-4">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Main Sidebar Navigation */}
      <Sidebar
        isCollapsed={isSidebarCollapsed}
        isOpenMobile={isOpenMobile}
        onCloseMobile={() => setIsOpenMobile(false)}
        currentPath="/sales"
      />

      {/* Main Content Viewport */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto transition-all duration-300">
        {/* Top Header */}
        <Header
          onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
          isCollapsed={isSidebarCollapsed}
          onOpenMobile={() => setIsOpenMobile(true)}
          onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
          onOpenPos={() => setIsPosOpen(true)}
          onAddNew={() => router.push("/orders/new")}
        />

        {/* Sales & Orders Main Container */}
        {!isFullyConnected ? (
          <ServerOfflineView pageTitle="Sales & Orders" />
        ) : (
          <main className="flex-1 p-4 md:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
            {/* Page Title & Action Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5">
                <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-orange-500 text-white shadow-sm shadow-orange-500/20">
                  <ShoppingBag className="w-5 h-5 stroke-[2.2]" />
                </div>
                <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
                  Sales & Order Management
                </h1>
              </div>
              <p className="text-xs md:text-sm text-slate-500 mt-1">
                Manage advance bookings, B2B orders, fulfillment tracking, automated stock reversals, and returns.
              </p>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-3">
              {/* View Switcher: Orders vs Analytics */}
              <div className="flex items-center p-1 bg-slate-200/80 rounded-xl">
                <button
                  onClick={() => setActiveMainView("orders")}
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all",
                    activeMainView === "orders"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  )}
                >
                  <ListFilter className="w-3.5 h-3.5" />
                  <span>Orders Table</span>
                </button>
                <button
                  onClick={() => setActiveMainView("analytics")}
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all",
                    activeMainView === "analytics"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  )}
                >
                  <BarChart3 className="w-3.5 h-3.5" />
                  <span>Sales Analytics</span>
                </button>
              </div>

              {/* Primary + Create Order CTA */}
              <button
                onClick={() => router.push("/orders/new")}
                className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs md:text-sm font-bold rounded-xl shadow-sm shadow-indigo-600/20 transition-all hover:shadow-md"
              >
                <Plus className="w-4 h-4 stroke-[3]" />
                <span>+ Create Order</span>
              </button>
            </div>
          </div>

          {/* KPI Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
            {/* Total Sales */}
            <div className="p-4 bg-white rounded-2xl border border-slate-200/90 shadow-xs">
              <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
                <span>Total Sales</span>
                <span className="p-1 rounded bg-orange-50 text-orange-600">Vol</span>
              </div>
              <div className="mt-2 text-xl md:text-2xl font-bold text-slate-900">
                {formatCurrency(metrics.totalSalesVolume)}
              </div>
              <div className="text-[11px] text-emerald-600 font-semibold mt-0.5 flex items-center gap-1">
                <TrendingUp className="w-3 h-3" />
                <span>{orders.length} orders recorded</span>
              </div>
            </div>

            {/* Pending Awaiting Dispatch */}
            <div
              onClick={() => {
                setActiveMainView("orders");
                setActiveTableTab("pending");
              }}
              className="p-4 bg-white hover:bg-amber-50/30 rounded-2xl border border-slate-200/90 shadow-xs cursor-pointer transition-colors"
            >
              <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
                <span>Pending Bookings</span>
                <Clock className="w-4 h-4 text-amber-500" />
              </div>
              <div className="mt-2 text-xl md:text-2xl font-bold text-amber-600">
                {orders.filter((o) => o.status === "pending" || o.status === "processing" || o.status === "packed" || o.status === "dispatched").length}
              </div>
              <div className="text-[11px] text-slate-500 font-medium mt-0.5">
                Reserved stock awaiting dispatch
              </div>
            </div>

            {/* Completed Invoices */}
            <div
              onClick={() => {
                setActiveMainView("orders");
                setActiveTableTab("completed");
              }}
              className="p-4 bg-white hover:bg-emerald-50/30 rounded-2xl border border-slate-200/90 shadow-xs cursor-pointer transition-colors"
            >
              <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
                <span>Completed / Invoiced</span>
                <FileCheck className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="mt-2 text-xl md:text-2xl font-bold text-emerald-600">
                {orders.filter((o) => o.status === "completed").length}
              </div>
              <div className="text-[11px] text-emerald-600 font-semibold mt-0.5">
                {metrics.orderToInvoiceConversionRate}% conversion rate
              </div>
            </div>

            {/* Returns & Vouchers */}
            <div
              onClick={() => {
                setActiveMainView("orders");
                setActiveTableTab("returns");
              }}
              className="p-4 bg-white hover:bg-purple-50/30 rounded-2xl border border-slate-200/90 shadow-xs cursor-pointer transition-colors"
            >
              <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
                <span>Sales Returns</span>
                <RotateCcw className="w-4 h-4 text-purple-600" />
              </div>
              <div className="mt-2 text-xl md:text-2xl font-bold text-purple-600">
                {returns.length}
              </div>
              <div className="text-[11px] text-slate-500 font-medium mt-0.5">
                {formatCurrency(metrics.totalReturnsAmount)} refunded
              </div>
            </div>
          </div>

          {/* Dynamic Main View: Table vs Analytics */}
          {activeMainView === "orders" ? (
            <OrderListTable
              orders={orders}
              returns={returns}
              activeTab={activeTableTab}
              onTabChange={(tab) => setActiveTableTab(tab)}
              onViewOrder={(order) => setSelectedOrderForDrawer(order)}
              onConvertToInvoice={handleConvertToInvoice}
              onCancelOrder={(order) => setOrderForCancel(order)}
              onProcessReturn={(order) => setOrderForReturn(order)}
              onDownloadBill={handleDownloadOrderBill}
              firestoreReturns={firestoreReturns}
              onNewOrder={() => router.push("/orders/new")}
            />
          ) : (
            <SalesAnalyticsView metrics={metrics} />
          )}
        </main>
        )}
      </div>

      {/* --- MODALS & DRAWERS --- */}

      {/* New Order Modal */}
      <NewOrderModal
        isOpen={isNewOrderModalOpen}
        onClose={() => setIsNewOrderModalOpen(false)}
        onOrderCreated={handleOrderCreated}
      />

      {/* Order Detail Drawer */}
      <OrderDetailDrawer
        order={selectedOrderForDrawer}
        orderReturns={firestoreReturns.filter(
          (r) => r.referenceId === selectedOrderForDrawer?.id
        )}
        onClose={() => setSelectedOrderForDrawer(null)}
        onConvertToInvoice={handleConvertToInvoice}
        onAdvanceFulfillment={handleAdvanceFulfillment}
        onCancelOrder={(order) => {
          setSelectedOrderForDrawer(null);
          setOrderForCancel(order);
        }}
        onProcessReturn={(order) => {
          setSelectedOrderForDrawer(null);
          setOrderForReturn(order);
        }}
      />

      {/* Sales Return Modal */}
      <SalesReturnModal
        order={orderForReturn}
        existingReturns={firestoreReturns.filter(
          (r) => r.referenceId === orderForReturn?.id
        )}
        isOpen={Boolean(orderForReturn)}
        onClose={() => setOrderForReturn(null)}
        onReturnProcessed={handleReturnProcessed}
      />

      {/* Cancel Order Modal */}
      <CancelOrderModal
        order={orderForCancel}
        isOpen={Boolean(orderForCancel)}
        onClose={() => setOrderForCancel(null)}
        onConfirmCancel={handleConfirmCancel}
      />

      {/* Quick POS Modal */}
      <QuickPosModal
        isOpen={isPosOpen}
        onClose={() => setIsPosOpen(false)}
        onCheckoutSuccess={() => {
          showToast("Walk-in POS invoice created and stock updated.");
        }}
      />

      {/* Global Command Palette (⌘K) */}
      <CommandPaletteModal
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        onOpenPos={() => setIsPosOpen(true)}
      />
    </div>
  );
}
