/**
 * @fileoverview Primary Product Management & Inventory Catalog Module
 * @module app/inventory/products/page
 *
 * Requirements & Standards:
 * - Conforms strictly to Retaillet UI Standards v1.2.0 (STANDARDS.md)
 * - Complete Product Data Specification: Product ID, Name, Brand, Category, SKU, Barcode,
 *   Unit, Purchase Price, Selling Price, Tax Bracket (0-28% GST), HSN Code, Minimum Stock,
 *   Image, and Catalog Status
 * - Statistics KPI Overview: Total Products, Low Stock Count, Out of Stock, Total Stock Value, Categories Count
 * - Interactive Modals: ProductFormModal (Creation/Edit with Profit Margin Calculator & Auto-SKU),
 *   BarcodeViewModal (Print thermal labels), StockAdjustmentModal (Instant adjustments),
 *   CategoryBrandUnitManagerModal (Master taxonomy management)
 * - Quick CSV Export functionality for accounting audits
 * - Connected with FastAPI backend (/api/v1/products) with resilient offline fallback
 * - Fully responsive across mobile (<768px), tablet (768-1024px), and desktop (>1024px)
 *
 * @author Senior Development Team
 */

"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Box,
  Plus,
  RefreshCw,
  Download,
  Layers,
  AlertTriangle,
  XCircle,
  CheckCircle2,
  DollarSign,
  TrendingUp,
  Tag,
  Boxes,
  SlidersHorizontal,
  FileSpreadsheet,
  X,
} from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Sidebar } from "@/components/layout/Sidebar";
import { QuickPosModal } from "@/components/pos/QuickPosModal";
import { CommandPaletteModal } from "@/components/dashboard/CommandPaletteModal";
import { ProductTable } from "@/components/products/ProductTable";
import { ProductFilterBar } from "@/components/products/ProductFilterBar";
import { ProductFormModal } from "@/components/products/ProductFormModal";
import { BarcodeViewModal } from "@/components/products/BarcodeViewModal";
import { StockAdjustmentModal } from "@/components/products/StockAdjustmentModal";
import { CategoryBrandUnitManagerModal } from "@/components/products/CategoryBrandUnitManagerModal";
import { ServerOfflineView } from "@/components/common/ServerOfflineView";
import { retailletApi, BackendProduct } from "@/lib/api";
import {
  createProduct as createFirestoreProduct,
  updateProduct as updateFirestoreProduct,
  deleteProduct as deleteFirestoreProduct,
} from "@/lib/services/productService";
import {
  getStockMovements,
  type StockMovementRecord,
} from "@/lib/services/inventoryService";
import {
  Product,
  ProductCategory,
  ProductBrand,
  ProductUnit,
  ProductFilterCriteria,
  ProductFormData,
  StockAdjustmentData,
  ProductSortField,
  SortOrder,
  TaxRateBracket,
} from "@/types/product-management";
import { formatCurrency, cn } from "@/lib/utils";

/**
 * Main Product Management Page Component
 */
export default function ProductsManagementPage() {
  const router = useRouter();
  // --- 1. Layout & Shell State ---
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isOpenMobile, setIsOpenMobile] = useState(false);
  const [isPosOpen, setIsPosOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);

  // --- 2. Master Catalog & Taxonomy State ---
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [brands, setBrands] = useState<ProductBrand[]>([]);
  const [units, setUnits] = useState<ProductUnit[]>([]);

  // --- 3. Backend Synchronization State ---
  const [isLoading, setIsLoading] = useState(false);
  const [isLiveApi, setIsLiveApi] = useState(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // --- 4. Filtering & Sorting State ---
  const [filters, setFilters] = useState<ProductFilterCriteria>({
    searchQuery: "",
    categoryId: "all",
    brandId: "all",
    stockStatus: "all",
    status: "all",
    sortBy: "createdAt",
    sortOrder: "desc",
  });

  // --- 5. Interactive Modals State ---
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [productToEdit, setProductToEdit] = useState<Product | null>(null);

  const [isBarcodeModalOpen, setIsBarcodeModalOpen] = useState(false);
  const [selectedBarcodeProduct, setSelectedBarcodeProduct] = useState<Product | null>(null);

  const [isStockModalOpen, setIsStockModalOpen] = useState(false);
  const [selectedStockProduct, setSelectedStockProduct] = useState<Product | null>(null);

  const [isTaxonomyModalOpen, setIsTaxonomyModalOpen] = useState(false);
  const [taxonomyModalTab, setTaxonomyModalTab] = useState<"categories" | "brands" | "units">("categories");

  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const [historyProduct, setHistoryProduct] = useState<Product | null>(null);
  const [historyRows, setHistoryRows] = useState<StockMovementRecord[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const handleOpenHistory = async (product: Product) => {
    setHistoryProduct(product);
    setLoadingHistory(true);
    try {
      const rows = await getStockMovements(product.id);
      setHistoryRows(rows);
    } catch {
      setHistoryRows([]);
    } finally {
      setLoadingHistory(false);
    }
  };

  // Helper Toast Notification
  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  }, []);

  // --- 6. Fetch Products from FastAPI Backend ---
  const loadBackendProducts = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await retailletApi.getProducts({ limit: 100 });
      if (res.isLive && res.data) {
        // Map backend entities to frontend strict Product type
        const mappedProducts: Product[] = res.data.map((bp: BackendProduct) => {
          const category =
            categories.find((c) => c.id === bp.category?.id) || {
              id: bp.category?.id || "cat-general",
              name: bp.category?.name || "General",
              code: bp.category?.code || "GEN",
              isActive: true,
            };

          const brand =
            brands.find((b) => b.id === bp.brand?.id) || {
              id: bp.brand?.id || "brand-general",
              name: bp.brand?.name || "Generic",
              code: bp.brand?.code || "GEN",
              isActive: true,
            };

          const unit =
            units.find((u) => u.id === bp.unit?.id) || {
              id: bp.unit?.id || "unit-pcs",
              name: bp.unit?.name || "Piece",
              shortCode: bp.unit?.short_code || "pcs",
              allowDecimals: false,
              isActive: true,
            };

          const raw = bp as unknown as Record<string, unknown>;
          return {
            id: bp.id,
            name: bp.name,
            brand,
            category,
            sku: bp.sku,
            barcode: bp.barcode || String(raw.barcode || `890${Math.floor(1000000000 + Math.random() * 9000000000)}`),
            unit,
            purchasePrice: Number(raw.purchasePrice ?? raw.costPrice ?? bp.cost_price) || 0,
            sellingPrice: Number(raw.sellingPrice ?? bp.selling_price) || 0,
            taxRate: (Number(raw.taxRate ?? bp.tax_rate) || 18) as TaxRateBracket,
            hsnCode: String(raw.hsnCode || "8517"),
            minStock: Number(raw.minStock ?? raw.minStockLevel ?? bp.low_stock_threshold) || 5,
            currentStock: Number(raw.currentStock ?? raw.stockQuantity ?? bp.current_stock) || 0,
            imageUrl: raw.imageUrl ? String(raw.imageUrl) : undefined,
            supplierId: raw.supplierId ? String(raw.supplierId) : undefined,
            supplierName: raw.supplierName ? String(raw.supplierName) : undefined,
            status: (raw.status === "active" || raw.status === "inactive" || raw.status === "archived"
              ? raw.status
              : bp.is_active !== false
              ? "active"
              : "inactive") as Product["status"],
            description: bp.description,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
        });

        setProducts(mappedProducts);
        setIsLiveApi(true);
      } else {
        setIsLiveApi(false);
      }
    } catch {
      setIsLiveApi(false);
    } finally {
      setIsLoading(false);
    }
  }, [categories, brands, units]);

  useEffect(() => {
    loadBackendProducts();
  }, [loadBackendProducts]);

  // --- 7. Derived Product Catalog Filtering & Sorting ---
  const filteredProducts = useMemo(() => {
    return products
      .filter((p) => {
        // Search Query (matches Name, SKU, Barcode, Brand)
        if (filters.searchQuery) {
          const q = filters.searchQuery.toLowerCase().trim();
          const matchesName = p.name.toLowerCase().includes(q);
          const matchesSku = p.sku.toLowerCase().includes(q);
          const matchesBarcode = p.barcode.includes(q);
          const matchesBrand = p.brand.name.toLowerCase().includes(q);
          if (!matchesName && !matchesSku && !matchesBarcode && !matchesBrand) {
            return false;
          }
        }

        // Category Filter
        if (filters.categoryId !== "all" && p.category.id !== filters.categoryId) {
          return false;
        }

        // Brand Filter
        if (filters.brandId !== "all" && p.brand.id !== filters.brandId) {
          return false;
        }

        // Status Filter
        if (filters.status !== "all" && p.status !== filters.status) {
          return false;
        }

        // Stock Status Filter
        if (filters.stockStatus === "in_stock") {
          if (p.currentStock <= p.minStock) return false;
        } else if (filters.stockStatus === "low_stock") {
          if (p.currentStock > p.minStock || p.currentStock <= 0) return false;
        } else if (filters.stockStatus === "out_of_stock") {
          if (p.currentStock > 0) return false;
        }

        return true;
      })
      .sort((a, b) => {
        const orderMultiplier = filters.sortOrder === "asc" ? 1 : -1;
        switch (filters.sortBy) {
          case "name":
            return a.name.localeCompare(b.name) * orderMultiplier;
          case "sku":
            return a.sku.localeCompare(b.sku) * orderMultiplier;
          case "sellingPrice":
            return (a.sellingPrice - b.sellingPrice) * orderMultiplier;
          case "purchasePrice":
            return (a.purchasePrice - b.purchasePrice) * orderMultiplier;
          case "currentStock":
            return (a.currentStock - b.currentStock) * orderMultiplier;
          case "createdAt":
          default:
            return (
              (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) *
              orderMultiplier
            );
        }
      });
  }, [products, filters]);

  // --- 8. Statistics Calculation ---
  const stats = useMemo(() => {
    let totalStockCostValue = 0;
    let totalStockRetailValue = 0;
    let lowStockCount = 0;
    let outOfStockCount = 0;

    products.forEach((p) => {
      totalStockCostValue += p.currentStock * p.purchasePrice;
      totalStockRetailValue += p.currentStock * p.sellingPrice;
      if (p.currentStock <= 0) {
        outOfStockCount++;
      } else if (p.currentStock <= p.minStock) {
        lowStockCount++;
      }
    });

    return {
      totalProducts: products.length,
      activeProducts: products.filter((p) => p.status === "active").length,
      lowStockCount,
      outOfStockCount,
      totalStockCostValue,
      totalStockRetailValue,
      potentialProfit: totalStockRetailValue - totalStockCostValue,
      categoriesCount: categories.filter((c) => c.isActive).length,
      brandsCount: brands.filter((b) => b.isActive).length,
    };
  }, [products, categories, brands]);

  // --- 9. CRUD & Interaction Handlers ---

  // Open Form for Adding New Product
  const handleAddNewProduct = () => {
    setProductToEdit(null);
    setIsFormModalOpen(true);
  };

  // Open Edit Product Page
  const handleEditProduct = (product: Product) => {
    router.push(`/inventory/products/new?id=${product.id}`);
  };

  // Commit Save (Create or Update)
  const handleSubmitProductForm = async (formData: ProductFormData) => {
    const selectedCategory =
      categories.find((c) => c.id === formData.categoryId) || categories[0];
    const selectedBrand =
      brands.find((b) => b.id === formData.brandId) || brands[0];
    const selectedUnit =
      units.find((u) => u.id === formData.unitId) || units[0];

    const payload: Omit<Product, "id"> & Record<string, unknown> = {
      name: formData.name,
      brand: selectedBrand,
      category: selectedCategory,
      sku: formData.sku,
      barcode: formData.barcode,
      unit: selectedUnit,
      purchasePrice: Number(formData.purchasePrice),
      sellingPrice: Number(formData.sellingPrice),
      costPrice: Number(formData.purchasePrice),
      taxRate: formData.taxRate,
      hsnCode: formData.hsnCode,
      minStock: Number(formData.minStock),
      minStockLevel: Number(formData.minStock),
      currentStock: Number(formData.currentStock),
      stockQuantity: Number(formData.currentStock),
      imageUrl: formData.imageUrl,
      status: formData.status,
      description: formData.description,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    try {
      if (formData.id) {
        await updateFirestoreProduct(formData.id, payload, formData.imageFile);
        await loadBackendProducts();
        showToast(`Updated product "${formData.name}" in Firestore`);
      } else {
        const newId = await createFirestoreProduct(payload, formData.imageFile);
        await loadBackendProducts();
        showToast(`Saved "${formData.name}" (${newId}) to products collection`);
      }
      setIsFormModalOpen(false);
    } catch (err: unknown) {
      showToast(
        err instanceof Error ? err.message : "Failed to save product"
      );
    }
  };

  // Quick Stock Adjustment
  const handleOpenStockModal = (product: Product) => {
    setSelectedStockProduct(product);
    setIsStockModalOpen(true);
  };

  const handleApplyStockAdjustment = (adjustment: StockAdjustmentData) => {
    setProducts((prev) =>
      prev.map((p) => {
        if (p.id === adjustment.productId) {
          let updatedStock = p.currentStock;
          if (adjustment.adjustmentType === "add") {
            updatedStock += adjustment.quantity;
          } else if (adjustment.adjustmentType === "reduce") {
            updatedStock = Math.max(0, updatedStock - adjustment.quantity);
          } else if (adjustment.adjustmentType === "set") {
            updatedStock = Math.max(0, adjustment.quantity);
          }
          return {
            ...p,
            currentStock: updatedStock,
            updatedAt: new Date().toISOString(),
          };
        }
        return p;
      })
    );
    showToast(`Inventory stock adjusted successfully`);
  };

  // View Barcode Label Modal
  const handleOpenBarcodeModal = (product: Product) => {
    setSelectedBarcodeProduct(product);
    setIsBarcodeModalOpen(true);
  };

  // Toggle Active/Inactive Status
  const handleToggleStatus = (product: Product) => {
    const nextStatus = product.status === "active" ? "inactive" : "active";
    setProducts((prev) =>
      prev.map((p) =>
        p.id === product.id
          ? { ...p, status: nextStatus, updatedAt: new Date().toISOString() }
          : p
      )
    );
    showToast(`Status changed to ${nextStatus}`);
  };

  // Delete Confirmation
  const handleDeleteProduct = (product: Product) => {
    setProductToDelete(product);
  };

  const confirmDeleteProduct = async () => {
    if (!productToDelete) return;
    const target = productToDelete;
    try {
      await deleteFirestoreProduct(target.id);
      setProducts((prev) => prev.filter((p) => p.id !== target.id));
      showToast(`Deleted product "${target.name}"`);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Failed to delete product");
    } finally {
      setProductToDelete(null);
    }
  };

  // Bulk Operations
  const handleBulkDelete = async (ids: string[]) => {
    try {
      await Promise.all(ids.map((id) => deleteFirestoreProduct(id)));
      setProducts((prev) => prev.filter((p) => !ids.includes(p.id)));
      showToast(`Deleted ${ids.length} products`);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Failed to delete products");
    }
  };

  const handleBulkStatusChange = (ids: string[], status: "active" | "inactive") => {
    setProducts((prev) =>
      prev.map((p) => (ids.includes(p.id) ? { ...p, status } : p))
    );
    showToast(`Updated status for ${ids.length} products`);
  };

  // Open Master Taxonomy Modal
  const handleOpenTaxonomyManager = (
    tab: "categories" | "brands" | "units" = "categories"
  ) => {
    setTaxonomyModalTab(tab);
    setIsTaxonomyModalOpen(true);
  };

  // Quick CSV Export
  const handleExportCSV = () => {
    const headers = [
      "Product ID",
      "Product Name",
      "Brand",
      "Category",
      "SKU",
      "Barcode",
      "Unit",
      "Cost Price ($)",
      "Selling Price ($)",
      "Gross Margin ($)",
      "GST Tax (%)",
      "HSN Code",
      "Current Stock",
      "Min Stock",
      "Status",
    ];

    const rows = filteredProducts.map((p) => [
      `"${p.id}"`,
      `"${p.name.replace(/"/g, '""')}"`,
      `"${p.brand.name.replace(/"/g, '""')}"`,
      `"${p.category.name.replace(/"/g, '""')}"`,
      `"${p.sku}"`,
      `"${p.barcode}"`,
      `"${p.unit.shortCode}"`,
      p.purchasePrice.toFixed(2),
      p.sellingPrice.toFixed(2),
      (p.sellingPrice - p.purchasePrice).toFixed(2),
      p.taxRate,
      `"${p.hsnCode}"`,
      p.currentStock,
      p.minStock,
      p.status,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `Retaillet_Product_Catalog_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    showToast(`Exported ${filteredProducts.length} items to CSV`);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* 1. Primary Responsive Navigation Sidebar */}
      <Sidebar
        isCollapsed={isSidebarCollapsed}
        isOpenMobile={isOpenMobile}
        onCloseMobile={() => setIsOpenMobile(false)}
        currentPath="/inventory/products"
      />

      {/* 2. Main Application Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <Header
          isCollapsed={isSidebarCollapsed}
          onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
          onOpenMobile={() => setIsOpenMobile(true)}
          onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
          onOpenPos={() => setIsPosOpen(true)}
          onAddNew={handleAddNewProduct}
        />

        {!isLiveApi ? (
          <ServerOfflineView pageTitle="Product Catalog" onRetry={() => loadBackendProducts()} />
        ) : (
          <main className="flex-1 p-4 md:p-6 lg:p-8 space-y-6 max-w-[1600px] w-full mx-auto">
            {/* Top Breadcrumb & Page Title Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
                <Link
                  href="/"
                  className="hover:text-orange-600 transition-colors font-medium"
                >
                  Dashboard
                </Link>
                <span>/</span>
                <span className="text-slate-600 font-medium">Inventory</span>
                <span>/</span>
                <span className="text-orange-600 font-bold">
                  Product Management
                </span>
              </div>

              <div className="flex items-center gap-3">
                <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2.5">
                  <div className="p-2 bg-indigo-600 text-white rounded-xl shadow-xs">
                    <Box className="w-6 h-6" />
                  </div>
                  Product Catalog
                </h1>
              </div>
            </div>

            {/* Quick Actions: Sync + Manage Taxonomies + Export + Add Product */}
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Refresh backend sync */}
              <button
                onClick={loadBackendProducts}
                disabled={isLoading}
                title="Refresh and sync catalog with backend"
                className="p-2.5 text-slate-600 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors shadow-2xs cursor-pointer"
              >
                <RefreshCw
                  className={cn(
                    "w-4 h-4",
                    isLoading && "animate-spin text-orange-500"
                  )}
                />
              </button>

              {/* Manage Categories / Brands Button */}
              <button
                onClick={() => handleOpenTaxonomyManager("categories")}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 hover:border-slate-300 transition-colors shadow-2xs cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5 text-slate-500" />
                <span className="hidden sm:inline">Taxonomies</span>
              </button>

              {/* Export CSV Button */}
              <button
                onClick={handleExportCSV}
                title="Export filtered catalog to CSV spreadsheet"
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 hover:border-slate-300 transition-colors shadow-2xs cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                <span>Export CSV</span>
              </button>

              {/* Primary + Add Product CTA */}
              <Link
                href="/inventory/products/new"
                className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-xs hover:shadow-sm transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>Add Product</span>
              </Link>
            </div>
          </div>

          {/* Toast Notification Banner */}
          {toastMessage && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-semibold flex items-center justify-between shadow-2xs animate-in fade-in duration-200">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>{toastMessage}</span>
              </div>
              <button
                onClick={() => setToastMessage(null)}
                className="text-emerald-700 hover:text-emerald-900"
              >
                <XCircle className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* 3. Statistics Overview KPI Cards (Responsive Grid) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Card 1: Total Catalog Items */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Total Products
                </span>
                <div className="p-2 bg-orange-50 text-orange-600 rounded-xl">
                  <Box className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl md:text-3xl font-extrabold text-slate-900">
                {stats.totalProducts}
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="text-emerald-600 font-bold">
                  {stats.activeProducts} Active
                </span>
                <span>•</span>
                <span>{stats.categoriesCount} Categories</span>
              </div>
            </div>

            {/* Card 2: Low Stock Alert (Clickable shortcut) */}
            <div
              onClick={() =>
                setFilters((prev) => ({
                  ...prev,
                  stockStatus: prev.stockStatus === "low_stock" ? "all" : "low_stock",
                }))
              }
              className={cn(
                "p-5 rounded-2xl border shadow-2xs space-y-2 cursor-pointer transition-all hover:border-amber-400",
                filters.stockStatus === "low_stock"
                  ? "bg-amber-50/80 border-amber-300 ring-2 ring-amber-400/30"
                  : "bg-white border-slate-200/90"
              )}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Low Stock Items
                </span>
                <div className="p-2 bg-amber-50 text-amber-600 rounded-xl">
                  <AlertTriangle className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl md:text-3xl font-extrabold text-amber-600">
                {stats.lowStockCount}
              </div>
              <p className="text-xs text-slate-500">
                Below threshold warning. Click to filter.
              </p>
            </div>

            {/* Card 3: Out of Stock (Clickable shortcut) */}
            <div
              onClick={() =>
                setFilters((prev) => ({
                  ...prev,
                  stockStatus:
                    prev.stockStatus === "out_of_stock" ? "all" : "out_of_stock",
                }))
              }
              className={cn(
                "p-5 rounded-2xl border shadow-2xs space-y-2 cursor-pointer transition-all hover:border-rose-400",
                filters.stockStatus === "out_of_stock"
                  ? "bg-rose-50/80 border-rose-300 ring-2 ring-rose-400/30"
                  : "bg-white border-slate-200/90"
              )}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Out of Stock
                </span>
                <div className="p-2 bg-rose-50 text-rose-600 rounded-xl">
                  <XCircle className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl md:text-3xl font-extrabold text-rose-600">
                {stats.outOfStockCount}
              </div>
              <p className="text-xs text-slate-500">
                Inventory zero count. Immediate restock needed.
              </p>
            </div>

            {/* Card 4: Total Stock Valuation */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Inventory Valuation
                </span>
                <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
                  <DollarSign className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl md:text-3xl font-extrabold text-slate-900">
                {formatCurrency(stats.totalStockRetailValue)}
              </div>
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <span>Cost: {formatCurrency(stats.totalStockCostValue)}</span>
                <span>•</span>
                <span className="text-emerald-600 font-bold">
                  +{formatCurrency(stats.potentialProfit)} profit
                </span>
              </div>
            </div>
          </div>

          {/* 4. Live Filter Bar */}
          <ProductFilterBar
            filters={filters}
            onChangeFilters={setFilters}
            categories={categories}
            brands={brands}
            matchedCount={filteredProducts.length}
            totalCount={products.length}
          />

          {/* 5. Master Product Data Table */}
          <ProductTable
            products={filteredProducts}
            sortBy={filters.sortBy}
            sortOrder={filters.sortOrder}
            onSortChange={(field: ProductSortField) =>
              setFilters((prev) => ({
                ...prev,
                sortBy: field,
                sortOrder:
                  prev.sortBy === field && prev.sortOrder === "asc"
                    ? "desc"
                    : "asc",
              }))
            }
            onEdit={handleEditProduct}
            onAdjustStock={handleOpenStockModal}
            onViewHistory={handleOpenHistory}
            onViewBarcode={handleOpenBarcodeModal}
            onDelete={handleDeleteProduct}
            onToggleStatus={handleToggleStatus}
            onBulkDelete={handleBulkDelete}
            onBulkStatusChange={handleBulkStatusChange}
          />
        </main>
        )}
      </div>

      {/* 6. Product Creation & Edit Modal */}
      <ProductFormModal
        isOpen={isFormModalOpen}
        productToEdit={productToEdit}
        categories={categories}
        brands={brands}
        units={units}
        onClose={() => setIsFormModalOpen(false)}
        onSubmit={handleSubmitProductForm}
        onOpenTaxonomyManager={handleOpenTaxonomyManager}
      />

      {/* 7. Barcode Preview & Print Label Modal */}
      <BarcodeViewModal
        isOpen={isBarcodeModalOpen}
        product={selectedBarcodeProduct}
        onClose={() => setIsBarcodeModalOpen(false)}
      />

      {/* 8. Quick Stock Adjustment Modal */}
      <StockAdjustmentModal
        isOpen={isStockModalOpen}
        product={selectedStockProduct}
        onClose={() => setIsStockModalOpen(false)}
        onConfirmAdjustment={handleApplyStockAdjustment}
      />

      {/* 9. Category, Brand & Unit Taxonomy Manager Modal */}
      <CategoryBrandUnitManagerModal
        isOpen={isTaxonomyModalOpen}
        onClose={() => setIsTaxonomyModalOpen(false)}
        categories={categories}
        brands={brands}
        units={units}
        onUpdateCategories={setCategories}
        onUpdateBrands={setBrands}
        onUpdateUnits={setUnits}
        defaultTab={taxonomyModalTab}
      />

      {/* 10. Delete Confirmation Dialog */}
      {productToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-sm w-full p-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto border border-rose-200">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Delete Product?
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Are you sure you want to delete{" "}
                <strong className="text-slate-800">
                  {productToDelete.name}
                </strong>
                ? This action cannot be undone.
              </p>
            </div>
            <div className="flex items-center justify-center gap-2.5 pt-2">
              <button
                onClick={() => setProductToDelete(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={confirmDeleteProduct}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 11. Quick POS Terminal Modal */}
      <QuickPosModal
        isOpen={isPosOpen}
        onClose={() => setIsPosOpen(false)}
        onCheckoutSuccess={() => loadBackendProducts()}
      />

      {/* 12. Global Command Palette Modal (⌘K) */}
      <CommandPaletteModal
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        onOpenPos={() => setIsPosOpen(true)}
      />
      {/* 11. Product Stock History Drawer */}
      {historyProduct && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-xs">
          <div className="bg-white w-full max-w-lg h-full shadow-2xl border-l border-slate-200 flex flex-col">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {historyProduct.name} — Stock History
                </h3>
                <p className="text-xs text-slate-500">
                  Current Quantity: {historyProduct.currentStock}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHistoryProduct(null)}
                className="p-2 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-3">
              {loadingHistory ? (
                <p className="text-xs text-slate-400">Loading movement history...</p>
              ) : historyRows.length === 0 ? (
                <p className="text-xs text-slate-400">No stock movements recorded yet.</p>
              ) : (
                historyRows.map((row, i) => {
                  const isIn = row.quantityDelta >= 0;
                  const dt =
                    row.createdAt &&
                    typeof (row.createdAt as { toDate?: () => Date }).toDate === "function"
                      ? (row.createdAt as { toDate: () => Date }).toDate().toLocaleString()
                      : "";
                  return (
                    <div
                      key={row.id || i}
                      className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-slate-800">
                          {row.type} {row.reason ? `• ${row.reason}` : ""}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {row.previousStock} → {row.newStock} {dt ? `• ${dt}` : ""}
                        </div>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-full font-bold shrink-0 ${
                          isIn
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-rose-100 text-rose-700"
                        }`}
                      >
                        {isIn ? `+${row.quantityDelta}` : row.quantityDelta}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
