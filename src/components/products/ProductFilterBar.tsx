/**
 * @fileoverview Live Search, Taxonomy & Stock Filter Bar for Product Catalog
 * @module components/products/ProductFilterBar
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI Standards v1.2.0 (STANDARDS.md)
 * - Multi-criteria live filtering (Name, SKU, Barcode, Category, Brand, Stock Status)
 * - Dynamic reset trigger and active filter pill counters
 * - Accessible and fully responsive across mobile, tablet, and desktop
 *
 * @author Senior Development Team
 */

"use client";

import React from "react";
import {
  Search,
  X,
  Filter,
  SlidersHorizontal,
  Layers,
  Award,
  AlertTriangle,
  RotateCcw,
  ArrowUpDown,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import {
  ProductFilterCriteria,
  ProductCategory,
  ProductBrand,
  StockStatus,
  ProductSortField,
  SortOrder,
} from "@/types/product-management";
import { cn } from "@/lib/utils";

export interface ProductFilterBarProps {
  /** Current active filter criteria */
  filters: ProductFilterCriteria;
  /** Callback to update filter criteria */
  onChangeFilters: (filters: ProductFilterCriteria) => void;
  /** Available categories */
  categories: ProductCategory[];
  /** Available brands */
  brands: ProductBrand[];
  /** Total count of filtered records */
  matchedCount: number;
  /** Total count of all catalog records */
  totalCount: number;
}

/**
 * Filter Bar Component for Master Products Catalog
 */
export function ProductFilterBar({
  filters,
  onChangeFilters,
  categories,
  brands,
  matchedCount,
  totalCount,
}: ProductFilterBarProps) {
  // Check if any non-default filter is currently applied
  const isFiltered =
    Boolean(filters.searchQuery) ||
    filters.categoryId !== "all" ||
    filters.brandId !== "all" ||
    filters.stockStatus !== "all" ||
    filters.status !== "all";

  const handleResetFilters = () => {
    onChangeFilters({
      searchQuery: "",
      categoryId: "all",
      brandId: "all",
      stockStatus: "all",
      status: "all",
      sortBy: "createdAt",
      sortOrder: "desc",
    });
  };

  const handleStockStatusChange = (status: StockStatus) => {
    onChangeFilters({ ...filters, stockStatus: status });
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-4 space-y-4">
      {/* Top Row: Search Input + Category + Brand + Sort */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        {/* Search Input Box */}
        <div className="relative flex-1 min-w-[260px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search catalog by product name, SKU, or barcode..."
            value={filters.searchQuery}
            onChange={(e) =>
              onChangeFilters({ ...filters, searchQuery: e.target.value })
            }
            className="w-full pl-10 pr-9 py-2.5 text-xs bg-slate-50/70 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 text-slate-900 placeholder:text-slate-400 transition-all font-medium"
          />
          {filters.searchQuery && (
            <button
              onClick={() => onChangeFilters({ ...filters, searchQuery: "" })}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-600 rounded-full transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Taxonomy Dropdowns & Sorter Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Category Filter */}
          <div className="relative min-w-[140px] flex-1 sm:flex-initial">
            <select
              value={filters.categoryId}
              onChange={(e) =>
                onChangeFilters({ ...filters, categoryId: e.target.value })
              }
              className="w-full pl-3 pr-8 py-2 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-colors cursor-pointer appearance-none"
            >
              <option value="all">All Categories</option>
              {categories
                .filter((c) => c.isActive)
                .map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
            </select>
            <Layers className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          {/* Brand Filter */}
          <div className="relative min-w-[130px] flex-1 sm:flex-initial">
            <select
              value={filters.brandId}
              onChange={(e) =>
                onChangeFilters({ ...filters, brandId: e.target.value })
              }
              className="w-full pl-3 pr-8 py-2 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-colors cursor-pointer appearance-none"
            >
              <option value="all">All Brands</option>
              {brands
                .filter((b) => b.isActive)
                .map((brand) => (
                  <option key={brand.id} value={brand.id}>
                    {brand.name}
                  </option>
                ))}
            </select>
            <Award className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          {/* Sort By Field */}
          <div className="relative min-w-[130px] flex-1 sm:flex-initial">
            <select
              value={filters.sortBy}
              onChange={(e) =>
                onChangeFilters({
                  ...filters,
                  sortBy: e.target.value as ProductSortField,
                })
              }
              className="w-full pl-3 pr-8 py-2 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-colors cursor-pointer appearance-none"
            >
              <option value="createdAt">Date Added</option>
              <option value="name">Product Name</option>
              <option value="sku">SKU Code</option>
              <option value="sellingPrice">Selling Price</option>
              <option value="purchasePrice">Cost Price</option>
              <option value="currentStock">Stock Level</option>
            </select>
            <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          {/* Sort Order Button (Asc / Desc) */}
          <button
            onClick={() =>
              onChangeFilters({
                ...filters,
                sortOrder: filters.sortOrder === "asc" ? "desc" : "asc",
              })
            }
            title={`Sort order: ${filters.sortOrder === "asc" ? "Ascending" : "Descending"}`}
            className="p-2 text-slate-600 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors cursor-pointer flex items-center justify-center"
          >
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-600" />
            <span className="sr-only">Toggle sort order</span>
          </button>

          {/* Reset Filters Trigger */}
          {isFiltered && (
            <button
              onClick={handleResetFilters}
              title="Reset all filters"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* Bottom Row: Stock Status Filter Pills + Status Filter + Count Match */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-100">
        {/* Stock Status Quick Tabs */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mr-1 hidden md:inline">
            Stock:
          </span>

          <button
            type="button"
            onClick={() => handleStockStatusChange("all")}
            className={cn(
              "px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer",
              filters.stockStatus === "all"
                ? "bg-slate-900 text-white shadow-2xs"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
            )}
          >
            All Stock
          </button>

          <button
            type="button"
            onClick={() => handleStockStatusChange("in_stock")}
            className={cn(
              "inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer",
              filters.stockStatus === "in_stock"
                ? "bg-emerald-600 text-white shadow-2xs"
                : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200/60"
            )}
          >
            <CheckCircle2 className="w-3 h-3" />
            <span>In Stock</span>
          </button>

          <button
            type="button"
            onClick={() => handleStockStatusChange("low_stock")}
            className={cn(
              "inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer",
              filters.stockStatus === "low_stock"
                ? "bg-amber-500 text-white shadow-2xs"
                : "bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200/60"
            )}
          >
            <AlertTriangle className="w-3 h-3" />
            <span>Low Stock</span>
          </button>

          <button
            type="button"
            onClick={() => handleStockStatusChange("out_of_stock")}
            className={cn(
              "inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer",
              filters.stockStatus === "out_of_stock"
                ? "bg-rose-600 text-white shadow-2xs"
                : "bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200/60"
            )}
          >
            <XCircle className="w-3 h-3" />
            <span>Out of Stock</span>
          </button>
        </div>

        {/* Right side: Catalog Status & Result Counter */}
        <div className="flex items-center gap-3 self-end sm:self-auto">
          {/* Status filter (Active / Inactive) */}
          <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg text-xs">
            <button
              onClick={() => onChangeFilters({ ...filters, status: "all" })}
              className={cn(
                "px-2 py-1 rounded-md font-semibold transition-all cursor-pointer",
                filters.status === "all"
                  ? "bg-white text-slate-800 shadow-2xs"
                  : "text-slate-500 hover:text-slate-800"
              )}
            >
              All Status
            </button>
            <button
              onClick={() => onChangeFilters({ ...filters, status: "active" })}
              className={cn(
                "px-2 py-1 rounded-md font-semibold transition-all cursor-pointer",
                filters.status === "active"
                  ? "bg-white text-emerald-700 shadow-2xs"
                  : "text-slate-500 hover:text-slate-800"
              )}
            >
              Active
            </button>
            <button
              onClick={() => onChangeFilters({ ...filters, status: "inactive" })}
              className={cn(
                "px-2 py-1 rounded-md font-semibold transition-all cursor-pointer",
                filters.status === "inactive"
                  ? "bg-white text-rose-700 shadow-2xs"
                  : "text-slate-500 hover:text-slate-800"
              )}
            >
              Inactive
            </button>
          </div>

          {/* Record Count */}
          <div className="text-xs text-slate-500 font-medium">
            Showing <strong className="text-slate-900">{matchedCount}</strong> of{" "}
            <span className="text-slate-600">{totalCount}</span> items
          </div>
        </div>
      </div>
    </div>
  );
}
