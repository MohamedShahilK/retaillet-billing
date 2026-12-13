/**
 * @fileoverview Primary High-Throughput POS Billing Terminal Component
 * @module components/billing/BillingTerminal
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI Standards v1.2.0 (STANDARDS.md)
 * - Split-screen architecture: Fast product catalog & barcode scanner on left,
 *   active cart, live statutory GST breakdown, and tender actions on right.
 * - Barcode scanner support with instant Enter key capture and auto-increment.
 * - Multi-tier discount system: Item-level (% or flat) AND bill-level (% or flat).
 * - Real-time stock validation with instant warning flags.
 * - Dynamic Place of Supply detection: Intra-State (CGST+SGST) vs Inter-State (IGST).
 * - Integrated with PaymentModal and GSTInvoiceViewModal.
 *
 * @author Senior Development Team
 */

"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  Search,
  ScanBarcode,
  Plus,
  Minus,
  Trash2,
  Percent,
  Tag,
  CreditCard,
  Receipt,
  ShoppingCart,
  AlertTriangle,
  RotateCcw,
  Sparkles,
  CheckCircle2,
  Package,
  Layers,
  ArrowRight,
} from "lucide-react";
import {
  BillingProduct,
  CustomerSummary,
  DiscountType,
  Invoice,
  InvoiceItem,
  InvoiceStatus,
  PaymentRecord,
} from "@/types/billing-management";
import {
  DEFAULT_BUSINESS_PROFILE,
  DEFAULT_WALK_IN_CUSTOMER,
  calculateItemDiscount,
  calculateItemTaxes,
  computeInvoiceGST,
  formatINR,
  generateInvoiceNumber,
  roundToTwo,
} from "@/lib/gst";
import { CustomerSelector } from "./CustomerSelector";
import { PaymentModal } from "./PaymentModal";
import { GSTInvoiceViewModal } from "./GSTInvoiceViewModal";
import { retailletApi, BackendProduct } from "@/lib/api";
import { createSale } from "@/lib/services/salesService";
import { TaxRateBracket } from "@/types/product-management";
import { cn } from "@/lib/utils";

export interface BillingTerminalProps {
  /** Optional callback fired when an invoice is issued to notify parent page */
  onInvoiceCreated?: (newInvoice: Invoice) => void;
}

export function BillingTerminal({ onInvoiceCreated }: BillingTerminalProps) {
  // --- 1. Master Data State ---
  const [customers, setCustomers] = useState<CustomerSummary[]>([DEFAULT_WALK_IN_CUSTOMER]);
  const [products, setProducts] = useState<BillingProduct[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);

  useEffect(() => {
    let isMounted = true;
    async function loadCatalogAndCustomers() {
      try {
        const [prodsRes, custsRes] = await Promise.all([
          retailletApi.getProducts({ limit: 100 }),
          retailletApi.getCustomers(),
        ]);

        if (isMounted) {
          if (prodsRes.data && prodsRes.data.length > 0) {
            const mappedProds: BillingProduct[] = prodsRes.data.map((p: BackendProduct) => {
              const sellingPrice = Number(p.selling_price) || 0;
              const costPrice = Number(p.cost_price) || 0;
              const taxRate = (Number(p.tax_rate) || 18) as TaxRateBracket;
              const currentStock = Number(p.current_stock) || 0;
              const minStock = Number(p.low_stock_threshold) || 5;

              return {
                id: p.id,
                name: p.name,
                sku: p.sku,
                barcode: p.barcode || "",
                hsnCode: "8517",
                category: p.category?.name || "General",
                brand: p.brand?.name || "Generic",
                unit: p.unit?.short_code || "pcs",
                sellingPrice,
                costPrice,
                mrp: sellingPrice,
                taxRate,
                stock: currentStock,
                currentStock,
                minStock,
                lowStockThreshold: minStock,
                isTaxInclusive: false,
              };
            });
            setProducts(mappedProds);
          }

          if (custsRes.data && custsRes.data.length > 0) {
            const mappedCusts: CustomerSummary[] = [
              DEFAULT_WALK_IN_CUSTOMER,
              ...custsRes.data.map((c) => ({
                id: c.id,
                name: c.name,
                mobile: c.phone || "",
                email: c.email || "",
                billingAddress: c.address || "",
                city: "",
                state: "Maharashtra",
                stateCode: "27",
                pincode: "",
                creditBalance: Number(c.current_balance) || 0,
                isWalkIn: false,
              })),
            ];
            setCustomers(mappedCusts);
          }
        }
      } catch {
        // Safe offline mode
      }
    }

    loadCatalogAndCustomers();
    return () => {
      isMounted = false;
    };
  }, []);

  // --- 2. Active Billing Register State ---
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerSummary>(
    DEFAULT_WALK_IN_CUSTOMER
  );
  const [cartItems, setCartItems] = useState<InvoiceItem[]>([]);
  const [billDiscountType, setBillDiscountType] = useState<DiscountType>("flat");
  const [billDiscountValue, setBillDiscountValue] = useState<number>(0);

  // Catalog filtering & search
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [barcodeNotification, setBarcodeNotification] = useState<string | null>(null);

  // Modals state
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [activeCreatedInvoice, setActiveCreatedInvoice] = useState<Invoice | null>(null);
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);

  // Ref for barcode input auto-focus
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Extract distinct product categories
  const categories = useMemo(() => {
    const cats = Array.from(new Set(products.map((p) => p.category)));
    return ["All", ...cats];
  }, [products]);

  // Next invoice number
  const currentInvoiceNumber = useMemo(() => {
    return generateInvoiceNumber(invoices.length + 1);
  }, [invoices.length]);

  // --- 3. Derived State: Tax & Cart Computations ---
  const isInterState = useMemo(() => {
    return selectedCustomer.stateCode !== DEFAULT_BUSINESS_PROFILE.stateCode;
  }, [selectedCustomer.stateCode]);

  const gstCalculations = useMemo(() => {
    return computeInvoiceGST(
      cartItems,
      DEFAULT_BUSINESS_PROFILE.stateCode,
      selectedCustomer.stateCode,
      selectedCustomer.state,
      billDiscountType,
      billDiscountValue
    );
  }, [
    cartItems,
    selectedCustomer.stateCode,
    selectedCustomer.state,
    billDiscountType,
    billDiscountValue,
  ]);

  // Filtered products list
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesCategory =
        selectedCategory === "All" || p.category === selectedCategory;
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.barcode.includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [products, selectedCategory, searchQuery]);

  // --- 4. Barcode Scanner & Cart Management ---
  const handleBarcodeOrSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    const term = searchQuery.trim().toLowerCase();
    // Check barcode exact match first, then SKU, then name
    const exactMatch =
      products.find((p) => p.barcode.toLowerCase() === term) ||
      products.find((p) => p.sku.toLowerCase() === term) ||
      products.find((p) => p.name.toLowerCase() === term);

    if (exactMatch) {
      handleAddToCart(exactMatch);
      setBarcodeNotification(`Scanned: ${exactMatch.name}`);
      setSearchQuery("");
      setTimeout(() => setBarcodeNotification(null), 2500);
    }
  };

  const handleAddToCart = (product: BillingProduct) => {
    setCartItems((prev) => {
      const existingIndex = prev.findIndex((item) => item.productId === product.id);

      if (existingIndex > -1) {
        // Increment quantity
        const existing = prev[existingIndex];
        const nextQty = existing.quantity + 1;
        const discountAmt = calculateItemDiscount(
          existing.unitPrice,
          nextQty,
          existing.discountType,
          existing.discountValue
        );
        const taxable = Math.max(0, existing.unitPrice * nextQty - discountAmt);
        const taxes = calculateItemTaxes(taxable, existing.taxRate, isInterState);

        const updated: InvoiceItem = {
          ...existing,
          quantity: nextQty,
          discountAmount: discountAmt,
          taxableAmount: taxable,
          cgstRate: taxes.cgstRate,
          cgstAmount: taxes.cgstAmount,
          sgstRate: taxes.sgstRate,
          sgstAmount: taxes.sgstAmount,
          igstRate: taxes.igstRate,
          igstAmount: taxes.igstAmount,
          taxAmount: taxes.taxAmount,
          totalAmount: taxes.totalAmount,
        };

        const clone = [...prev];
        clone[existingIndex] = updated;
        return clone;
      }

      // Add new line item
      const initialQty = 1;
      const discountAmt = 0;
      const taxable = product.sellingPrice * initialQty;
      const taxes = calculateItemTaxes(taxable, product.taxRate, isInterState);

      const newItem: InvoiceItem = {
        id: `item-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        productId: product.id,
        name: product.name,
        sku: product.sku,
        barcode: product.barcode,
        hsnCode: product.hsnCode,
        quantity: initialQty,
        unit: product.unit,
        unitPrice: product.sellingPrice,
        mrp: product.mrp,
        discountType: "flat",
        discountValue: 0,
        discountAmount: discountAmt,
        taxableAmount: taxable,
        taxRate: product.taxRate,
        cgstRate: taxes.cgstRate,
        cgstAmount: taxes.cgstAmount,
        sgstRate: taxes.sgstRate,
        sgstAmount: taxes.sgstAmount,
        igstRate: taxes.igstRate,
        igstAmount: taxes.igstAmount,
        taxAmount: taxes.taxAmount,
        totalAmount: taxes.totalAmount,
        availableStock: product.stock,
      };

      return [...prev, newItem];
    });
  };

  const handleUpdateQuantity = (itemId: string, newQty: number) => {
    if (newQty <= 0) {
      handleRemoveItem(itemId);
      return;
    }

    setCartItems((prev) =>
      prev.map((item) => {
        if (item.id !== itemId) return item;

        const discountAmt = calculateItemDiscount(
          item.unitPrice,
          newQty,
          item.discountType,
          item.discountValue
        );
        const taxable = Math.max(0, item.unitPrice * newQty - discountAmt);
        const taxes = calculateItemTaxes(taxable, item.taxRate, isInterState);

        return {
          ...item,
          quantity: newQty,
          discountAmount: discountAmt,
          taxableAmount: taxable,
          cgstRate: taxes.cgstRate,
          cgstAmount: taxes.cgstAmount,
          sgstRate: taxes.sgstRate,
          sgstAmount: taxes.sgstAmount,
          igstRate: taxes.igstRate,
          igstAmount: taxes.igstAmount,
          taxAmount: taxes.taxAmount,
          totalAmount: taxes.totalAmount,
        };
      })
    );
  };

  const handleUpdateItemDiscount = (
    itemId: string,
    type: DiscountType,
    val: number
  ) => {
    setCartItems((prev) =>
      prev.map((item) => {
        if (item.id !== itemId) return item;

        const discountAmt = calculateItemDiscount(
          item.unitPrice,
          item.quantity,
          type,
          val
        );
        const taxable = Math.max(0, item.unitPrice * item.quantity - discountAmt);
        const taxes = calculateItemTaxes(taxable, item.taxRate, isInterState);

        return {
          ...item,
          discountType: type,
          discountValue: val,
          discountAmount: discountAmt,
          taxableAmount: taxable,
          cgstRate: taxes.cgstRate,
          cgstAmount: taxes.cgstAmount,
          sgstRate: taxes.sgstRate,
          sgstAmount: taxes.sgstAmount,
          igstRate: taxes.igstRate,
          igstAmount: taxes.igstAmount,
          taxAmount: taxes.taxAmount,
          totalAmount: taxes.totalAmount,
        };
      })
    );
  };

  const handleRemoveItem = (itemId: string) => {
    setCartItems((prev) => prev.filter((i) => i.id !== itemId));
  };

  const handleClearCart = () => {
    if (cartItems.length === 0) return;
    if (window.confirm("Clear all items in current cart?")) {
      setCartItems([]);
      setBillDiscountValue(0);
    }
  };

  // Recalculate cart item taxes whenever selectedCustomer changes (Intra vs Inter-State change)
  useEffect(() => {
    setCartItems((prev) =>
      prev.map((item) => {
        const taxable = Math.max(
          0,
          item.unitPrice * item.quantity - item.discountAmount
        );
        const taxes = calculateItemTaxes(taxable, item.taxRate, isInterState);
        return {
          ...item,
          cgstRate: taxes.cgstRate,
          cgstAmount: taxes.cgstAmount,
          sgstRate: taxes.sgstRate,
          sgstAmount: taxes.sgstAmount,
          igstRate: taxes.igstRate,
          igstAmount: taxes.igstAmount,
          taxAmount: taxes.taxAmount,
          totalAmount: taxes.totalAmount,
        };
      })
    );
  }, [isInterState]);

  // --- 5. Payment Completion & Invoice Generation ---
  const handlePaymentSuccess = async (
    payments: PaymentRecord[],
    status: InvoiceStatus,
    amountPaid: number,
    balanceDue: number
  ) => {
    const today = new Date().toISOString().split("T")[0];
    const nowIso = new Date().toISOString();

    try {
      const savedSale = await createSale({
        customerId: selectedCustomer.id !== "walk-in" ? selectedCustomer.id : null,
        customerName: selectedCustomer.name,
        customerGstin: selectedCustomer.gstin || null,
        isInterstate: isInterState,
        items: cartItems.map((ci) => ({
          productId: ci.productId,
          productName: ci.name,
          sku: ci.sku || "",
          quantity: ci.quantity,
          unitPrice: ci.unitPrice,
          gstRate: ci.taxRate,
          discountAmount: ci.discountAmount,
        })),
        billDiscount: gstCalculations.billDiscountAmount,
        paymentMethod: payments[0]?.method || "CASH",
        amountPaid,
        notes: "",
      });

      // Reflect reduced quantities immediately in local POS product list
      setProducts((prev) =>
        prev.map((prod) => {
          const soldQty = cartItems
            .filter((ci) => ci.productId === prod.id)
            .reduce((s, ci) => s + ci.quantity, 0);
          return soldQty > 0
            ? { ...prod, stock: Math.max(0, prod.stock - soldQty) }
            : prod;
        })
      );

      const newInvoice: Invoice = {
        id: savedSale.id,
        invoiceNumber: savedSale.invoiceNumber || currentInvoiceNumber,
        invoiceDate: today,
        dueDate: today,
        invoiceType: "TAX_INVOICE",
        status,
        business: DEFAULT_BUSINESS_PROFILE,
        customer: selectedCustomer,
        placeOfSupply: selectedCustomer.state,
        placeOfSupplyCode: selectedCustomer.stateCode,
        reverseCharge: false,
        items: [...cartItems],
        subtotal: gstCalculations.subtotal,
        itemDiscountTotal: gstCalculations.totalItemDiscount,
        billDiscountType,
        billDiscountValue,
        billDiscountAmount: gstCalculations.billDiscountAmount,
        totalDiscount: gstCalculations.totalDiscount,
        taxableAmount: gstCalculations.taxableAmount,
        cgstTotal: gstCalculations.totalCGST,
        sgstTotal: gstCalculations.totalSGST,
        igstTotal: gstCalculations.totalIGST,
        totalTax: gstCalculations.totalTax,
        roundOff: gstCalculations.roundOff,
        grandTotal: gstCalculations.grandTotal,
        amountPaid,
        balanceDue,
        hsnBreakdown: gstCalculations.hsnSummary,
        payments,
        cashierName: "Cashier 01 (POS Terminal)",
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      setInvoices((prev) => [newInvoice, ...prev]);
      if (onInvoiceCreated) {
        onInvoiceCreated(newInvoice);
      }

      setIsPaymentModalOpen(false);
      setActiveCreatedInvoice(newInvoice);
      setIsInvoiceModalOpen(true);

      setCartItems([]);
      setBillDiscountValue(0);
      setSelectedCustomer(DEFAULT_WALK_IN_CUSTOMER);
    } catch (err: unknown) {
      // Firestore transaction rolled back automatically — stock is untouched
      alert(
        err instanceof Error
          ? `Billing failed (stock restored/unchanged): ${err.message}`
          : "Billing failed. Stock has not been deducted."
      );
    }
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-slate-100 overflow-hidden">
      {/* Barcode scan notification banner */}
      {barcodeNotification && (
        <div className="bg-emerald-600 text-white text-xs font-bold py-1 px-4 text-center animate-in slide-in-from-top duration-200 shrink-0 flex items-center justify-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{barcodeNotification}</span>
        </div>
      )}

      {/* Main Terminal Split Screen: Left (Catalog) | Right (Cart & Totals) */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-0 overflow-hidden">
        {/* ========================================================================= */}
        {/* LEFT PANE: PRODUCT SEARCH, BARCODE SCANNER & CATALOG (7 Cols) */}
        {/* ========================================================================= */}
        <div className="lg:col-span-7 flex flex-col bg-white border-r border-slate-200 overflow-hidden">
          {/* Top Bar: Search & Barcode Input */}
          <div className="p-3 sm:p-4 bg-white border-b border-slate-200/80 shrink-0 space-y-3">
            <form onSubmit={handleBarcodeOrSearchSubmit} className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  ref={searchInputRef}
                  type="text"
                  placeholder="Scan barcode, enter SKU, or search product name... (Press Enter to Add)"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-10 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500 font-medium transition-all"
                />
                <div className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                  <ScanBarcode className="w-4 h-4" />
                </div>
              </div>

              <button
                type="submit"
                className="px-4 py-2 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-xl shadow-xs transition-colors shrink-0 flex items-center gap-1.5"
              >
                <span>Add / Scan</span>
              </button>
            </form>

            {/* Category Filter Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={cn(
                    "px-3 py-1.5 rounded-lg font-semibold shrink-0 transition-colors",
                    selectedCategory === cat
                      ? "bg-orange-500 text-white shadow-xs"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  )}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Product Cards Grid */}
          <div className="flex-1 overflow-y-auto p-3 sm:p-4">
            {filteredProducts.length === 0 ? (
              <div className="h-64 flex flex-col items-center justify-center text-center text-slate-400">
                <Package className="w-10 h-10 text-slate-300 mb-2" />
                <p className="text-sm font-semibold text-slate-600">No products found</p>
                <p className="text-xs text-slate-400 mt-0.5">Add products to your catalog to begin selling.</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
                {filteredProducts.map((prod) => {
                const isOutOfStock = prod.stock <= 0;
                const isLowStock = prod.stock > 0 && prod.stock <= (prod.lowStockThreshold || 3);
                const inCart = cartItems.find((i) => i.productId === prod.id);

                return (
                  <div
                    key={prod.id}
                    onClick={() => !isOutOfStock && handleAddToCart(prod)}
                    className={cn(
                      "group bg-white rounded-xl border p-3 flex flex-col justify-between transition-all relative overflow-hidden select-none",
                      isOutOfStock
                        ? "opacity-60 border-slate-200 cursor-not-allowed"
                        : "border-slate-200 hover:border-orange-500 hover:shadow-md cursor-pointer active:scale-98"
                    )}
                  >
                    {/* In-cart count badge */}
                    {inCart && (
                      <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-orange-500 text-white font-bold text-[10px] flex items-center justify-center shadow-xs">
                        {inCart.quantity}
                      </div>
                    )}

                    <div>
                      {/* Product header tags: Tax and Category */}
                      <div className="flex items-center justify-between text-[10px] text-slate-500 mb-1">
                        <span className="truncate max-w-[90px] uppercase font-semibold">
                          {prod.category}
                        </span>
                        <span className="font-mono bg-slate-100 text-slate-700 px-1.5 py-0.2 rounded font-bold">
                          {prod.taxRate}% GST
                        </span>
                      </div>

                      <h4 className="font-bold text-xs text-slate-900 line-clamp-2 leading-tight group-hover:text-orange-600 transition-colors">
                        {prod.name}
                      </h4>

                      <div className="flex items-center gap-2 mt-1 font-mono text-[10px] text-slate-400">
                        <span>SKU: {prod.sku}</span>
                        <span>•</span>
                        <span>HSN: {prod.hsnCode}</span>
                      </div>
                    </div>

                    <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between">
                      <div>
                        <span className="text-sm font-extrabold text-slate-900 block leading-tight">
                          {formatINR(prod.sellingPrice, false)}
                        </span>
                        {prod.mrp > prod.sellingPrice && (
                          <span className="text-[10px] text-slate-400 line-through">
                            MRP {formatINR(prod.mrp, false)}
                          </span>
                        )}
                      </div>

                      {/* Stock availability indicator */}
                      <div>
                        {isOutOfStock ? (
                          <span className="text-[10px] font-bold text-red-600 bg-red-50 px-1.5 py-0.5 rounded">
                            Sold Out
                          </span>
                        ) : isLowStock ? (
                          <span className="text-[10px] font-bold text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded flex items-center gap-0.5">
                            <AlertTriangle className="w-2.5 h-2.5" />
                            {prod.stock} Left
                          </span>
                        ) : (
                          <span className="text-[10px] font-semibold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded">
                            {prod.stock} in stock
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
              </div>
            )}
          </div>
        </div>

        {/* ========================================================================= */}
        {/* RIGHT PANE: ACTIVE CART & FINANCIAL SETTLEMENT ENGINE (5 Cols) */}
        {/* ========================================================================= */}
        <div className="lg:col-span-5 flex flex-col bg-slate-50 overflow-hidden">
          {/* 1. Header with Customer Selector */}
          <div className="p-3 border-b border-slate-200 bg-white shrink-0 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-sm text-slate-900">
                  Billing Register
                </span>
                <span className="font-mono text-xs text-orange-600 bg-orange-50 border border-orange-200 px-2 py-0.5 rounded-md font-bold">
                  {currentInvoiceNumber}
                </span>
              </div>

              {cartItems.length > 0 && (
                <button
                  onClick={handleClearCart}
                  className="text-xs text-slate-400 hover:text-red-600 flex items-center gap-1 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Cart</span>
                </button>
              )}
            </div>

            <CustomerSelector
              selectedCustomer={selectedCustomer}
              onSelectCustomer={setSelectedCustomer}
              businessStateCode={DEFAULT_BUSINESS_PROFILE.stateCode}
              customers={customers}
              onAddNewCustomer={(newC) => setCustomers((prev) => [newC, ...prev])}
            />
          </div>

          {/* 2. Cart Items List */}
          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {cartItems.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center p-6 text-center text-slate-400">
                <div className="w-14 h-14 rounded-2xl bg-white border border-slate-200 flex items-center justify-center mb-3 shadow-xs">
                  <ShoppingCart className="w-7 h-7 text-slate-300" />
                </div>
                <h4 className="font-bold text-slate-700 text-sm">Cart is Empty</h4>
                <p className="text-xs text-slate-400 max-w-xs mt-1">
                  Click items from catalog on the left or scan a barcode to begin billing.
                </p>
              </div>
            ) : (
              cartItems.map((item) => {
                const isOverStock = item.quantity >= item.availableStock;

                return (
                  <div
                    key={item.id}
                    className="bg-white rounded-xl border border-slate-200 p-2.5 shadow-2xs hover:border-slate-300 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <h5 className="font-bold text-xs text-slate-900 truncate">
                            {item.name}
                          </h5>
                          <span className="font-mono text-[10px] text-slate-500 bg-slate-100 px-1 rounded">
                            {item.hsnCode}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5 font-mono">
                          <span>
                            {formatINR(item.unitPrice, false)} / {item.unit}
                          </span>
                          <span>•</span>
                          <span>Tax: {item.taxRate}%</span>
                        </div>
                      </div>

                      {/* Line Item Total */}
                      <div className="text-right shrink-0">
                        <span className="font-extrabold text-sm text-slate-900 block">
                          {formatINR(item.totalAmount)}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          (Tax: {formatINR(item.taxAmount)})
                        </span>
                      </div>
                    </div>

                    {/* Quantity & Discount Controls */}
                    <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                      {/* Quantity stepper */}
                      <div className="flex items-center border border-slate-200 rounded-lg overflow-hidden bg-slate-50">
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateQuantity(item.id, item.quantity - 1)
                          }
                          className="p-1 hover:bg-slate-200 text-slate-600 transition-colors"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <input
                          type="number"
                          min="1"
                          max={item.availableStock}
                          value={item.quantity}
                          onChange={(e) =>
                            handleUpdateQuantity(
                              item.id,
                              parseInt(e.target.value) || 1
                            )
                          }
                          className="w-10 text-center text-xs font-bold bg-white py-1 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateQuantity(item.id, item.quantity + 1)
                          }
                          className="p-1 hover:bg-slate-200 text-slate-600 transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Item-level discount input */}
                      <div className="flex items-center gap-1 text-[11px]">
                        <span className="text-slate-400">Disc:</span>
                        <div className="flex items-center border border-slate-200 rounded-md bg-white">
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateItemDiscount(
                                item.id,
                                item.discountType === "percentage" ? "flat" : "percentage",
                                item.discountValue
                              )
                            }
                            className="px-1 py-0.5 text-[10px] font-bold bg-slate-100 text-slate-600 hover:bg-slate-200 rounded-l"
                          >
                            {item.discountType === "percentage" ? "%" : "₹"}
                          </button>
                          <input
                            type="number"
                            min="0"
                            value={item.discountValue || ""}
                            placeholder="0"
                            onChange={(e) =>
                              handleUpdateItemDiscount(
                                item.id,
                                item.discountType,
                                parseFloat(e.target.value) || 0
                              )
                            }
                            className="w-12 px-1 py-0.5 text-center text-[11px] font-semibold focus:outline-none"
                          />
                        </div>
                      </div>

                      {/* Remove line item */}
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(item.id)}
                        className="p-1 text-slate-400 hover:text-red-500 rounded transition-colors"
                        title="Remove item"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Stock warning */}
                    {isOverStock && (
                      <div className="mt-1 text-[10px] text-amber-600 font-semibold flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" />
                        <span>Maximum on-hand stock ({item.availableStock} {item.unit}) reached!</span>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* 3. Bill Discount & Statutory GST Breakdown Summary (Sticky Bottom) */}
          <div className="p-3 bg-white border-t border-slate-200 shrink-0 space-y-2 shadow-xs">
            {/* Bill-level discount toggle */}
            <div className="flex items-center justify-between text-xs pb-2 border-b border-slate-100">
              <span className="font-semibold text-slate-600 flex items-center gap-1">
                <Tag className="w-3.5 h-3.5 text-orange-500" />
                <span>Invoice-Level Discount:</span>
              </span>

              <div className="flex items-center gap-1.5">
                <div className="bg-slate-100 p-0.5 rounded-lg flex items-center border border-slate-200 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setBillDiscountType("flat")}
                    className={cn(
                      "px-2 py-0.5 rounded font-bold transition-colors",
                      billDiscountType === "flat"
                        ? "bg-white text-orange-600 shadow-2xs"
                        : "text-slate-500"
                    )}
                  >
                    ₹ Flat
                  </button>
                  <button
                    type="button"
                    onClick={() => setBillDiscountType("percentage")}
                    className={cn(
                      "px-2 py-0.5 rounded font-bold transition-colors",
                      billDiscountType === "percentage"
                        ? "bg-white text-orange-600 shadow-2xs"
                        : "text-slate-500"
                    )}
                  >
                    % Percent
                  </button>
                </div>

                <input
                  type="number"
                  min="0"
                  value={billDiscountValue || ""}
                  placeholder="0"
                  onChange={(e) =>
                    setBillDiscountValue(parseFloat(e.target.value) || 0)
                  }
                  className="w-16 px-2 py-1 text-xs font-bold text-right border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
            </div>

            {/* Tax & Totals Breakdown */}
            <div className="space-y-1 text-xs text-slate-600 font-medium">
              <div className="flex justify-between">
                <span>Subtotal ({cartItems.length} items):</span>
                <span className="font-mono text-slate-800">
                  {formatINR(gstCalculations.subtotal)}
                </span>
              </div>

              {(gstCalculations.totalDiscount ?? 0) > 0 && (
                <div className="flex justify-between text-emerald-600">
                  <span>Total Discount:</span>
                  <span className="font-mono">
                    -{formatINR(gstCalculations.totalDiscount ?? 0)}
                  </span>
                </div>
              )}

              <div className="flex justify-between">
                <span>Taxable Amount:</span>
                <span className="font-mono text-slate-800">
                  {formatINR(gstCalculations.taxableAmount)}
                </span>
              </div>

              {/* Intra vs Inter-State Tax Split Display */}
              {!isInterState ? (
                <>
                  <div className="flex justify-between text-[11px] text-slate-500">
                    <span>CGST (Central Tax 50%):</span>
                    <span className="font-mono">
                      +{formatINR(gstCalculations.totalCGST)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[11px] text-slate-500">
                    <span>SGST (State Tax 50%):</span>
                    <span className="font-mono">
                      +{formatINR(gstCalculations.totalSGST)}
                    </span>
                  </div>
                </>
              ) : (
                <div className="flex justify-between text-[11px] text-blue-600">
                  <span>IGST (Integrated Tax 100%):</span>
                  <span className="font-mono">
                    +{formatINR(gstCalculations.totalIGST)}
                  </span>
                </div>
              )}

              {gstCalculations.roundOff !== 0 && (
                <div className="flex justify-between text-[11px] text-slate-400">
                  <span>Round-off:</span>
                  <span className="font-mono">
                    {gstCalculations.roundOff > 0 ? "+" : ""}
                    {formatINR(gstCalculations.roundOff)}
                  </span>
                </div>
              )}

              {/* Grand Total Bar */}
              <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-slate-500 block uppercase tracking-wider">
                    Net Amount Payable
                  </span>
                  <span className="text-2xl font-black text-slate-900">
                    {formatINR(gstCalculations.grandTotal)}
                  </span>
                </div>

                <button
                  type="button"
                  disabled={cartItems.length === 0}
                  onClick={() => setIsPaymentModalOpen(true)}
                  className={cn(
                    "px-6 py-3 rounded-xl font-bold text-sm text-white flex items-center gap-2 shadow-md transition-all active:scale-98",
                    cartItems.length === 0
                      ? "bg-slate-300 cursor-not-allowed shadow-none"
                      : "bg-orange-500 hover:bg-orange-600 hover:shadow-orange-500/30"
                  )}
                >
                  <CreditCard className="w-4 h-4" />
                  <span>Tender & Pay</span>
                  <ArrowRight className="w-4 h-4 ml-1" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tender & Payment Processing Modal */}
      <PaymentModal
        isOpen={isPaymentModalOpen}
        onClose={() => setIsPaymentModalOpen(false)}
        grandTotal={gstCalculations.grandTotal}
        invoiceNumber={currentInvoiceNumber}
        customerName={selectedCustomer.name}
        onCompletePayment={handlePaymentSuccess}
      />

      {/* Generated GST Invoice View & Print Modal */}
      <GSTInvoiceViewModal
        isOpen={isInvoiceModalOpen}
        invoice={activeCreatedInvoice}
        onClose={() => setIsInvoiceModalOpen(false)}
      />
    </div>
  );
}
