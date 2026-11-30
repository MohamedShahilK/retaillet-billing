/**
 * @fileoverview High-Performance Product Catalog Table Component
 * @module components/products/ProductTable
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI Standards v1.2.0 (STANDARDS.md)
 * - Image preview thumbnail with fallback initial badge
 * - SKU/Barcode tags with quick copy and barcode preview triggers
 * - Stock status badges (In Stock, Low Stock, Out of Stock)
 * - Pricing with live margin percentage and GST tax rates
 * - Action menu (Edit, Adjust Stock, View Barcode, Delete)
 * - Selection checkbox for single or bulk operations
 *
 * @author Senior Development Team
 */

"use client";

import React, { useState } from "react";
import {
  MoreVertical,
  Edit,
  Sliders,
  Barcode as BarcodeIcon,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Copy,
  Check,
  ArrowUpDown,
  Tag,
  Eye,
  ImageIcon,
} from "lucide-react";
import {
  Product,
  ProductSortField,
  SortOrder,
} from "@/types/product-management";
import { cn, formatCurrency } from "@/lib/utils";
import { useSystemHealth } from "@/context/SystemHealthContext";
import { ServerOfflineCard } from "@/components/common/ServerOfflineCard";

export interface ProductTableProps {
  /** Filtered list of products to display */
  products: Product[];
  /** Currently active sorting field */
  sortBy: ProductSortField;
  /** Current sorting order */
  sortOrder: SortOrder;
  /** Callback when sorting column header is clicked */
  onSortChange: (field: ProductSortField) => void;
  /** Callback to edit a product */
  onEdit: (product: Product) => void;
  /** Callback to open stock adjustment modal */
  onAdjustStock: (product: Product) => void;
  /** Callback to view/print barcode label */
  onViewBarcode: (product: Product) => void;
  /** Callback to delete product */
  onDelete: (product: Product) => void;
  /** Callback to toggle product active status */
  onToggleStatus: (product: Product) => void;
  /** Bulk action: Delete selected products */
  onBulkDelete?: (ids: string[]) => void;
  /** Bulk action: Update status */
  onBulkStatusChange?: (ids: string[], status: "active" | "inactive") => void;
}

/**
 * Product Catalog Data Table
 */
export function ProductTable({
  products,
  sortBy,
  sortOrder,
  onSortChange,
  onEdit,
  onAdjustStock,
  onViewBarcode,
  onDelete,
  onToggleStatus,
  onBulkDelete,
  onBulkStatusChange,
}: ProductTableProps) {
  const { isFullyConnected } = useSystemHealth();
  // Selected product IDs for bulk operations
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  // Open action menu product ID
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  // Copied SKU or Barcode indicator
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(products.map((p) => p.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleCopy = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 1500);
  };

  const isAllSelected =
    products.length > 0 && selectedIds.length === products.length;

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden flex flex-col">
      {/* Bulk Action Header Bar (visible when items selected) */}
      {selectedIds.length > 0 && (
        <div className="bg-orange-50/80 border-b border-orange-200 px-4 py-2.5 flex items-center justify-between animate-in fade-in">
          <div className="flex items-center gap-2 text-xs font-bold text-orange-900">
            <span className="w-5 h-5 rounded-full bg-orange-500 text-white flex items-center justify-center text-[11px]">
              {selectedIds.length}
            </span>
            <span>Items Selected</span>
          </div>

          <div className="flex items-center gap-2">
            {onBulkStatusChange && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onBulkStatusChange(selectedIds, "active");
                    setSelectedIds([]);
                  }}
                  className="px-2.5 py-1 text-xs font-semibold text-emerald-800 bg-emerald-100 hover:bg-emerald-200 rounded-lg transition-colors cursor-pointer"
                >
                  Mark Active
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onBulkStatusChange(selectedIds, "inactive");
                    setSelectedIds([]);
                  }}
                  className="px-2.5 py-1 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                >
                  Mark Inactive
                </button>
              </>
            )}

            {onBulkDelete && (
              <button
                type="button"
                onClick={() => {
                  if (
                    confirm(
                      `Are you sure you want to delete ${selectedIds.length} selected products?`
                    )
                  ) {
                    onBulkDelete(selectedIds);
                    setSelectedIds([]);
                  }
                }}
                className="inline-flex items-center gap-1 px-3 py-1 text-xs font-bold text-rose-700 bg-rose-100 hover:bg-rose-200 rounded-lg transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Selected</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Main Table Responsive Scroll Container */}
      <div className="overflow-x-auto min-h-[380px]">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/90 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider select-none">
              {/* Checkbox */}
              <th className="py-3 px-4 w-10 text-center">
                <input
                  type="checkbox"
                  checked={isAllSelected}
                  onChange={handleSelectAll}
                  aria-label="Select all products"
                  className="rounded border-slate-300 text-orange-500 focus:ring-orange-500 cursor-pointer"
                />
              </th>

              {/* Product Info (Name, Brand, Category, Image) */}
              <th
                onClick={() => onSortChange("name")}
                className="py-3 px-4 cursor-pointer hover:text-slate-900 transition-colors"
              >
                <div className="flex items-center gap-1.5">
                  <span>Product Info</span>
                  <ArrowUpDown className="w-3 h-3 text-slate-400" />
                </div>
              </th>

              {/* SKU & Barcode */}
              <th
                onClick={() => onSortChange("sku")}
                className="py-3 px-4 cursor-pointer hover:text-slate-900 transition-colors"
              >
                <div className="flex items-center gap-1.5">
                  <span>SKU & Barcode</span>
                  <ArrowUpDown className="w-3 h-3 text-slate-400" />
                </div>
              </th>

              {/* Purchase / Cost Price */}
              <th
                onClick={() => onSortChange("purchasePrice")}
                className="py-3 px-4 text-right cursor-pointer hover:text-slate-900 transition-colors"
              >
                <div className="flex items-center justify-end gap-1.5">
                  <span>Cost Price</span>
                  <ArrowUpDown className="w-3 h-3 text-slate-400" />
                </div>
              </th>

              {/* Retail / Selling Price & Margin */}
              <th
                onClick={() => onSortChange("sellingPrice")}
                className="py-3 px-4 text-right cursor-pointer hover:text-slate-900 transition-colors"
              >
                <div className="flex items-center justify-end gap-1.5">
                  <span>Selling Price & Margin</span>
                  <ArrowUpDown className="w-3 h-3 text-slate-400" />
                </div>
              </th>

              {/* Tax Rate & HSN */}
              <th className="py-3 px-4 text-center">Tax / HSN</th>

              {/* Stock Status */}
              <th
                onClick={() => onSortChange("currentStock")}
                className="py-3 px-4 text-center cursor-pointer hover:text-slate-900 transition-colors"
              >
                <div className="flex items-center justify-center gap-1.5">
                  <span>Stock Status</span>
                  <ArrowUpDown className="w-3 h-3 text-slate-400" />
                </div>
              </th>

              {/* Status */}
              <th className="py-3 px-4 text-center">Status</th>

              {/* Action Menu */}
              <th className="py-3 px-4 text-right w-16">Actions</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100 text-xs">
            {products.length === 0 ? (
              <tr>
                <td colSpan={9} className="p-0">
                  {!isFullyConnected ? (
                    <ServerOfflineCard entityName="products" />
                  ) : (
                    <div className="py-16 text-center text-slate-500">
                      <div className="max-w-xs mx-auto space-y-2">
                        <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto text-slate-400">
                          <ImageIcon className="w-6 h-6" />
                        </div>
                        <p className="text-sm font-bold text-slate-800">
                          No matching products found
                        </p>
                        <p className="text-xs text-slate-400">
                          Try adjusting your live search term, category, brand, or stock status filters.
                        </p>
                      </div>
                    </div>
                  )}
                </td>
              </tr>
            ) : (
              products.map((product) => {
                const isSelected = selectedIds.includes(product.id);
                const isOutOfStock = product.currentStock <= 0;
                const isLowStock =
                  product.currentStock <= product.minStock && !isOutOfStock;
                const grossMargin = product.sellingPrice - product.purchasePrice;
                const marginPct =
                  product.sellingPrice > 0
                    ? ((grossMargin / product.sellingPrice) * 100).toFixed(0)
                    : "0";

                return (
                  <tr
                    key={product.id}
                    className={cn(
                      "hover:bg-slate-50/80 transition-colors group",
                      isSelected && "bg-orange-50/30"
                    )}
                  >
                    {/* Checkbox */}
                    <td className="py-3 px-4 text-center">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => handleSelectRow(product.id)}
                        aria-label={`Select ${product.name}`}
                        className="rounded border-slate-300 text-orange-500 focus:ring-orange-500 cursor-pointer"
                      />
                    </td>

                    {/* Product Info */}
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        {/* Image Thumbnail Preview */}
                        <div className="w-11 h-11 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center relative">
                          {product.imageUrl ? (
                            <img
                              src={product.imageUrl}
                              alt={product.name}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                (e.target as HTMLImageElement).style.display =
                                  "none";
                              }}
                            />
                          ) : (
                            <span className="text-xs font-bold text-slate-400">
                              {product.brand.name.slice(0, 2).toUpperCase()}
                            </span>
                          )}
                        </div>

                        {/* Details */}
                        <div className="min-w-0 max-w-[280px]">
                          <div className="font-bold text-slate-900 hover:text-orange-600 transition-colors truncate">
                            {product.name}
                          </div>
                          <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                            <span className="text-[11px] font-semibold text-slate-600">
                              {product.brand.name}
                            </span>
                            <span className="text-slate-300">•</span>
                            <span
                              className="text-[10px] font-semibold px-1.5 py-0.2 rounded-md"
                              style={{
                                backgroundColor: `${product.category.colorHex || "#F97316"}15`,
                                color: product.category.colorHex || "#EA580C",
                              }}
                            >
                              {product.category.name}
                            </span>
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* SKU & Barcode */}
                    <td className="py-3 px-4 font-mono">
                      <div className="space-y-1">
                        <div className="flex items-center gap-1">
                          <span className="font-bold text-slate-800 text-[11px]">
                            {product.sku}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopy(product.sku)}
                            title="Copy SKU"
                            className="p-0.5 text-slate-400 hover:text-slate-700 transition-colors"
                          >
                            {copiedCode === product.sku ? (
                              <Check className="w-3 h-3 text-emerald-600" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                        </div>

                        <div className="flex items-center gap-1 text-[11px] text-slate-500">
                          <BarcodeIcon className="w-3.5 h-3.5 text-slate-400" />
                          <span>{product.barcode}</span>
                          <button
                            type="button"
                            onClick={() => onViewBarcode(product)}
                            title="Preview / Print Barcode"
                            className="text-[10px] text-orange-600 hover:underline font-sans font-medium ml-1"
                          >
                            View
                          </button>
                        </div>
                      </div>
                    </td>

                    {/* Cost Price */}
                    <td className="py-3 px-4 text-right font-medium text-slate-600">
                      {formatCurrency(product.purchasePrice, true)}
                    </td>

                    {/* Selling Price & Margin */}
                    <td className="py-3 px-4 text-right">
                      <div className="font-bold text-slate-900 text-sm">
                        {formatCurrency(product.sellingPrice, true)}
                      </div>
                      <div className="flex items-center justify-end gap-1 mt-0.5">
                        <span
                          className={cn(
                            "text-[10px] font-bold px-1.5 py-0.2 rounded",
                            grossMargin >= 0
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-rose-50 text-rose-700"
                          )}
                        >
                          {grossMargin >= 0 ? `+${marginPct}%` : `${marginPct}%`}{" "}
                          margin
                        </span>
                      </div>
                    </td>

                    {/* Tax & HSN */}
                    <td className="py-3 px-4 text-center">
                      <span className="inline-block px-2 py-0.5 text-[11px] font-bold bg-slate-100 text-slate-700 rounded-md">
                        {product.taxRate}% GST
                      </span>
                      {product.hsnCode && (
                        <span className="block text-[10px] text-slate-400 font-mono mt-0.5">
                          HSN: {product.hsnCode}
                        </span>
                      )}
                    </td>

                    {/* Stock Status Badge */}
                    <td className="py-3 px-4 text-center">
                      <div className="flex flex-col items-center gap-1">
                        {isOutOfStock ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                            <XCircle className="w-3 h-3 text-rose-600" />
                            Out of Stock (0)
                          </span>
                        ) : isLowStock ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                            <AlertTriangle className="w-3 h-3 text-amber-600" />
                            Low Stock ({product.currentStock} {product.unit.shortCode})
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            {product.currentStock} {product.unit.shortCode}
                          </span>
                        )}

                        <button
                          type="button"
                          onClick={() => onAdjustStock(product)}
                          className="text-[10px] text-orange-600 hover:text-orange-700 font-semibold underline cursor-pointer"
                        >
                          Adjust Stock
                        </button>
                      </div>
                    </td>

                    {/* Status Toggle */}
                    <td className="py-3 px-4 text-center">
                      <button
                        type="button"
                        onClick={() => onToggleStatus(product)}
                        className={cn(
                          "px-2.5 py-0.5 rounded-full text-[10px] font-bold transition-colors cursor-pointer",
                          product.status === "active"
                            ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                            : "bg-slate-200 text-slate-700 hover:bg-slate-300"
                        )}
                      >
                        {product.status === "active" ? "Active" : "Inactive"}
                      </button>
                    </td>

                    {/* Action Menu */}
                    <td className="py-3 px-4 text-right relative">
                      <div className="inline-block text-left">
                        <button
                          type="button"
                          onClick={() =>
                            setOpenMenuId(
                              openMenuId === product.id ? null : product.id
                            )
                          }
                          aria-label="Product actions"
                          className="p-1.5 text-slate-400 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                        >
                          <MoreVertical className="w-4 h-4" />
                        </button>

                        {/* Dropdown Menu */}
                        {openMenuId === product.id && (
                          <div
                            onMouseLeave={() => setOpenMenuId(null)}
                            className="absolute right-4 mt-1 w-44 bg-white border border-slate-200 rounded-xl shadow-xl py-1.5 z-30 text-left animate-in fade-in zoom-in-95 duration-100"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                onEdit(product);
                              }}
                              className="w-full flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                            >
                              <Edit className="w-3.5 h-3.5 text-slate-400" />
                              <span>Edit Product</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                onAdjustStock(product);
                              }}
                              className="w-full flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                            >
                              <Sliders className="w-3.5 h-3.5 text-slate-400" />
                              <span>Adjust Stock</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                onViewBarcode(product);
                              }}
                              className="w-full flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                            >
                              <BarcodeIcon className="w-3.5 h-3.5 text-slate-400" />
                              <span>View Barcode</span>
                            </button>

                            <div className="my-1 border-t border-slate-100" />

                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                onDelete(product);
                              }}
                              className="w-full flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                              <span>Delete Product</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Table Footer with Summary */}
      <div className="p-4 bg-slate-50/80 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
        <div>
          Showing <span className="font-bold text-slate-800">{products.length}</span>{" "}
          items in this view
        </div>

        <div className="flex items-center gap-4 text-xs font-medium">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            <span>In Stock</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
            <span>Low Stock</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
            <span>Out of Stock</span>
          </div>
        </div>
      </div>
    </div>
  );
}
