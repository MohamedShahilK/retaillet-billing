/**
 * @fileoverview Searchable Audit Log Table for Stock Movement Ledger
 * @module components/inventory/StockMovementLedgerTable
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI Standards v1.2.0 (STANDARDS.md)
 * - The Golden Principle of Stock: Complete visibility into where stock came from and went
 * - Columns: Date/Time, Product, Transaction Type badge, Reference ID, Quantity Change,
 *   Balance After, Logged By, and Notes.
 * - Real-time client-side search, type filters, warehouse filters, sorting, and CSV export.
 *
 * @author Senior Inventory & Stock Ledger Engineer
 */

"use client";

import React, { useState, useMemo } from "react";
import {
  Search,
  Filter,
  ArrowUpDown,
  Download,
  Calendar,
  Warehouse,
  User,
  ArrowUpRight,
  ArrowDownLeft,
  RotateCcw,
  AlertTriangle,
  Layers,
  Package,
  Copy,
  Check,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  History,
  X,
  ExternalLink,
} from "lucide-react";
import {
  StockMovement,
  StockMovementType,
  WarehouseLocation,
} from "@/types/inventory-management";
import { formatCurrency, cn } from "@/lib/utils";
import { useSystemHealth } from "@/context/SystemHealthContext";
import { ServerOfflineCard } from "@/components/common/ServerOfflineCard";

export interface StockMovementLedgerTableProps {
  /** Array of immutable stock movements */
  movements: StockMovement[];
  /** Warehouses list for location filter */
  warehouses: WarehouseLocation[];
  /** Callback when user clicks 'Inspect Product Lifecycle' */
  onSelectProductHistory?: (productId: string) => void;
  /** Optional container class name */
  className?: string;
}

/**
 * Maps transaction type to styling and human labels
 */
function getMovementBadge(type: StockMovementType) {
  switch (type) {
    case "PURCHASE":
      return {
        label: "Purchase (+)",
        badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
        icon: ArrowUpRight,
      };
    case "COMPLETED_SALE":
      return {
        label: "Sale (-)",
        badgeClass: "bg-slate-100 text-slate-800 border-slate-300",
        icon: ArrowDownLeft,
      };
    case "CUSTOMER_RETURN":
      return {
        label: "Customer Return (+)",
        badgeClass: "bg-blue-50 text-blue-700 border-blue-200",
        icon: RotateCcw,
      };
    case "PURCHASE_RETURN":
      return {
        label: "Vendor Return (-)",
        badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
        icon: ArrowDownLeft,
      };
    case "DAMAGED_EXPIRED":
      return {
        label: "Damaged / Expired (-)",
        badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
        icon: AlertTriangle,
      };
    case "STOCK_CORRECTION":
      return {
        label: "Audit Correction",
        badgeClass: "bg-purple-50 text-purple-700 border-purple-200",
        icon: Layers,
      };
    case "OPENING_STOCK":
    default:
      return {
        label: "Opening Stock (+)",
        badgeClass: "bg-orange-50 text-orange-700 border-orange-200",
        icon: Package,
      };
  }
}

/**
 * Format timestamp into readable localized date
 */
function formatLedgerDate(isoString: string): string {
  try {
    const d = new Date(isoString);
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).format(d);
  } catch {
    return isoString;
  }
}

export function StockMovementLedgerTable({
  movements,
  warehouses,
  onSelectProductHistory,
  className,
}: StockMovementLedgerTableProps) {
  const { isFullyConnected } = useSystemHealth();
  // Filter states
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState<string>("ALL");
  const [selectedWarehouseId, setSelectedWarehouseId] = useState<string>("ALL");
  const [selectedDateRange, setSelectedDateRange] = useState<string>("ALL");
  const [sortField, setSortField] = useState<"timestamp" | "quantity" | "productName">("timestamp");
  const [sortAscending, setSortAscending] = useState(false);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Copy reference state
  const [copiedRefId, setCopiedRefId] = useState<string | null>(null);

  const handleCopyRef = (refId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(refId);
    setCopiedRefId(refId);
    setTimeout(() => setCopiedRefId(null), 2000);
  };

  // Filter & Sort Computations
  const filteredMovements = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    const now = new Date();

    return movements.filter((item) => {
      // 1. Search Query filter
      if (query) {
        const matchesName = item.productName.toLowerCase().includes(query);
        const matchesSku = item.sku.toLowerCase().includes(query);
        const matchesRef = item.referenceId.toLowerCase().includes(query);
        const matchesLoggedBy = item.loggedBy.toLowerCase().includes(query);
        const matchesNotes = item.notes?.toLowerCase().includes(query) ?? false;
        if (!matchesName && !matchesSku && !matchesRef && !matchesLoggedBy && !matchesNotes) {
          return false;
        }
      }

      // 2. Transaction Type filter
      if (selectedType !== "ALL" && item.type !== selectedType) {
        return false;
      }

      // 3. Warehouse Location filter
      if (selectedWarehouseId !== "ALL" && item.warehouseId !== selectedWarehouseId) {
        return false;
      }

      // 4. Date Range filter
      if (selectedDateRange !== "ALL") {
        const itemDate = new Date(item.timestamp);
        const diffDays =
          (now.getTime() - itemDate.getTime()) / (1000 * 60 * 60 * 24);

        if (selectedDateRange === "TODAY" && diffDays > 1) return false;
        if (selectedDateRange === "WEEK" && diffDays > 7) return false;
        if (selectedDateRange === "MONTH" && diffDays > 30) return false;
      }

      return true;
    }).sort((a, b) => {
      let comparison = 0;
      if (sortField === "timestamp") {
        comparison =
          new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime();
      } else if (sortField === "quantity") {
        comparison = a.quantity - b.quantity;
      } else if (sortField === "productName") {
        comparison = a.productName.localeCompare(b.productName);
      }
      return sortAscending ? comparison : -comparison;
    });
  }, [
    movements,
    searchQuery,
    selectedType,
    selectedWarehouseId,
    selectedDateRange,
    sortField,
    sortAscending,
  ]);

  // Paginated items
  const totalPages = Math.ceil(filteredMovements.length / pageSize) || 1;
  const paginatedMovements = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredMovements.slice(start, start + pageSize);
  }, [filteredMovements, currentPage, pageSize]);

  // Export to CSV function
  const handleExportCSV = () => {
    const headers = [
      "Timestamp",
      "Product Name",
      "SKU",
      "Category",
      "Transaction Type",
      "Reference ID",
      "Quantity Change",
      "Unit",
      "Balance After",
      "Warehouse",
      "Logged By",
      "Notes",
    ];

    const rows = filteredMovements.map((m) => [
      `"${m.timestamp}"`,
      `"${m.productName.replace(/"/g, '""')}"`,
      `"${m.sku}"`,
      `"${m.category}"`,
      `"${m.typeLabel}"`,
      `"${m.referenceId}"`,
      m.quantity,
      `"${m.unit}"`,
      m.balanceAfter,
      `"${m.warehouseName}"`,
      `"${m.loggedBy}"`,
      `"${(m.notes || "").replace(/"/g, '""')}"`,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `retaillet_stock_ledger_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const clearAllFilters = () => {
    setSearchQuery("");
    setSelectedType("ALL");
    setSelectedWarehouseId("ALL");
    setSelectedDateRange("ALL");
    setCurrentPage(1);
  };

  return (
    <div
      className={cn(
        "bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden flex flex-col",
        className
      )}
    >
      {/* Top Controls Toolbar */}
      <div className="p-4 md:p-5 border-b border-slate-100 space-y-3.5 bg-slate-50/50">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Search Box */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search by Product, SKU, Reference ID, Auditor..."
              className="w-full pl-9 pr-9 py-2 bg-white border border-slate-200 rounded-xl text-xs md:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Quick Actions (Export CSV & Sorting) */}
          <div className="flex items-center gap-2 self-start lg:self-auto">
            <button
              onClick={handleExportCSV}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-xl transition-colors shadow-2xs cursor-pointer"
              title="Export filtered records to CSV"
            >
              <Download className="w-3.5 h-3.5 text-slate-500" />
              <span>Export CSV</span>
            </button>

            <button
              onClick={() => setSortAscending(!sortAscending)}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-xl transition-colors shadow-2xs cursor-pointer"
              title="Toggle sort direction"
            >
              <ArrowUpDown className="w-3.5 h-3.5 text-slate-500" />
              <span>{sortAscending ? "Oldest First" : "Newest First"}</span>
            </button>
          </div>
        </div>

        {/* Secondary Filter Dropdowns */}
        <div className="flex flex-wrap items-center gap-2.5 pt-1 text-xs">
          {/* Transaction Type Filter */}
          <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 shadow-2xs">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={selectedType}
              onChange={(e) => {
                setSelectedType(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-transparent text-slate-700 font-medium focus:outline-hidden cursor-pointer"
            >
              <option value="ALL">All Transaction Types</option>
              <option value="PURCHASE">Purchases (+)</option>
              <option value="COMPLETED_SALE">Completed Sales (-)</option>
              <option value="CUSTOMER_RETURN">Customer Returns (+)</option>
              <option value="PURCHASE_RETURN">Vendor Returns (-)</option>
              <option value="DAMAGED_EXPIRED">Damaged / Expired (-)</option>
              <option value="STOCK_CORRECTION">Audit Corrections (+/-)</option>
              <option value="OPENING_STOCK">Opening Stock (+)</option>
            </select>
          </div>

          {/* Warehouse Location Filter */}
          <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 shadow-2xs">
            <Warehouse className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={selectedWarehouseId}
              onChange={(e) => {
                setSelectedWarehouseId(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-transparent text-slate-700 font-medium focus:outline-hidden cursor-pointer max-w-[180px] truncate"
            >
              <option value="ALL">All Warehouses & Hubs</option>
              {warehouses.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </div>

          {/* Date Range Filter */}
          <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 shadow-2xs">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={selectedDateRange}
              onChange={(e) => {
                setSelectedDateRange(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-transparent text-slate-700 font-medium focus:outline-hidden cursor-pointer"
            >
              <option value="ALL">All Time</option>
              <option value="TODAY">Last 24 Hours</option>
              <option value="WEEK">Last 7 Days</option>
              <option value="MONTH">Last 30 Days</option>
            </select>
          </div>

          {(searchQuery ||
            selectedType !== "ALL" ||
            selectedWarehouseId !== "ALL" ||
            selectedDateRange !== "ALL") && (
            <button
              onClick={clearAllFilters}
              className="text-xs text-orange-600 hover:text-orange-700 font-semibold underline underline-offset-2 ml-1 cursor-pointer"
            >
              Reset Filters
            </button>
          )}

          <div className="ml-auto text-xs text-slate-500 font-medium">
            Showing <strong className="text-slate-900">{filteredMovements.length}</strong> transactions
          </div>
        </div>
      </div>

      {/* Ledger Table Data */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-600 uppercase font-bold text-[10px] tracking-wider">
            <tr>
              <th className="py-3 px-4">Date / Time</th>
              <th className="py-3 px-4">Product Name & SKU</th>
              <th className="py-3 px-4">Transaction Type</th>
              <th className="py-3 px-4">Reference ID</th>
              <th className="py-3 px-4 text-right">Quantity Change</th>
              <th className="py-3 px-4 text-right">Balance After</th>
              <th className="py-3 px-4">Warehouse</th>
              <th className="py-3 px-4">Logged By</th>
              <th className="py-3 px-4">Notes & Reason</th>
              <th className="py-3 px-4 text-center">Audit</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {paginatedMovements.length > 0 ? (
              paginatedMovements.map((movement) => {
                const badgeConfig = getMovementBadge(movement.type);
                const BadgeIcon = badgeConfig.icon;
                const isPositive = movement.quantity > 0;
                const isZero = movement.quantity === 0;

                return (
                  <tr
                    key={movement.id}
                    className="hover:bg-slate-50/80 transition-colors group"
                  >
                    {/* 1. Date / Time */}
                    <td className="py-3.5 px-4 whitespace-nowrap text-slate-600 font-medium">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span>{formatLedgerDate(movement.timestamp)}</span>
                      </div>
                    </td>

                    {/* 2. Product Name & SKU */}
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900 group-hover:text-orange-600 transition-colors">
                        {movement.productName}
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-0.5">
                        <span className="font-mono bg-slate-100 px-1.5 py-0.2 rounded text-slate-600 font-medium">
                          {movement.sku}
                        </span>
                        <span>•</span>
                        <span>{movement.category}</span>
                      </div>
                    </td>

                    {/* 3. Transaction Type */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border",
                          badgeConfig.badgeClass
                        )}
                      >
                        <BadgeIcon className="w-3 h-3" />
                        {badgeConfig.label}
                      </span>
                    </td>

                    {/* 4. Reference ID */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200/80 px-2.5 py-1 rounded-md text-slate-700 font-mono text-[11px] font-semibold transition-colors">
                        <span>{movement.referenceId}</span>
                        <button
                          onClick={(e) => handleCopyRef(movement.referenceId, e)}
                          className="text-slate-400 hover:text-slate-600 cursor-pointer"
                          title="Copy reference code"
                        >
                          {copiedRefId === movement.referenceId ? (
                            <Check className="w-3 h-3 text-emerald-600" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </button>
                      </div>
                    </td>

                    {/* 5. Quantity Change */}
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <span
                        className={cn(
                          "inline-block font-extrabold text-sm px-2 py-0.5 rounded-md",
                          isPositive
                            ? "text-emerald-700 bg-emerald-50"
                            : isZero
                            ? "text-slate-700 bg-slate-100"
                            : "text-rose-700 bg-rose-50"
                        )}
                      >
                        {isPositive ? `+${movement.quantity}` : movement.quantity}{" "}
                        <span className="text-[10px] font-normal opacity-80">
                          {movement.unit}
                        </span>
                      </span>
                    </td>

                    {/* 6. Balance After */}
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <span className="font-extrabold text-slate-900 text-sm font-mono">
                        {movement.balanceAfter}{" "}
                        <span className="text-[10px] text-slate-400 font-normal">
                          {movement.unit}
                        </span>
                      </span>
                    </td>

                    {/* 7. Warehouse */}
                    <td className="py-3.5 px-4 whitespace-nowrap text-slate-600 text-[11px]">
                      <div className="flex items-center gap-1.5">
                        <Warehouse className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate max-w-[140px]" title={movement.warehouseName}>
                          {movement.warehouseName}
                        </span>
                      </div>
                    </td>

                    {/* 8. Logged By */}
                    <td className="py-3.5 px-4 whitespace-nowrap text-slate-700 text-[11px]">
                      <div className="flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="font-medium">{movement.loggedBy}</span>
                      </div>
                    </td>

                    {/* 9. Notes & Reason */}
                    <td className="py-3.5 px-4 text-slate-500 max-w-[200px] text-[11px]">
                      <div className="truncate" title={movement.notes || "Standard movement"}>
                        {movement.notes || (
                          <span className="text-slate-300 italic">No notes</span>
                        )}
                      </div>
                    </td>

                    {/* 10. Actions / Lifecycle Drawer */}
                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                      {onSelectProductHistory && (
                        <button
                          onClick={() => onSelectProductHistory(movement.productId)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-slate-600 hover:text-orange-600 hover:bg-orange-50 border border-slate-200 transition-colors cursor-pointer"
                          title="Inspect product stock timeline"
                        >
                          <History className="w-3 h-3 text-orange-500" />
                          <span>Audit</span>
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={10} className="p-0">
                  {!isFullyConnected ? (
                    <ServerOfflineCard entityName="stock movements" />
                  ) : (
                    <div className="py-12 text-center text-slate-400">
                      <div className="max-w-xs mx-auto space-y-3">
                        <FileSpreadsheet className="w-10 h-10 mx-auto text-slate-300" />
                        <p className="text-sm font-semibold text-slate-700">
                          No stock movements found
                        </p>
                        <p className="text-xs text-slate-400">
                          No transactions match the selected filters or search terms.
                        </p>
                        <button
                          onClick={clearAllFilters}
                          className="px-3 py-1.5 bg-orange-500 text-white text-xs font-semibold rounded-lg hover:bg-orange-600 transition-colors cursor-pointer"
                        >
                          Reset All Filters
                        </button>
                      </div>
                    </div>
                  )}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination & Status Footer */}
      <div className="p-4 border-t border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600">
        <div className="flex items-center gap-2">
          <span>Rows per page:</span>
          <select
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setCurrentPage(1);
            }}
            className="px-2 py-1 bg-white border border-slate-200 rounded-md text-xs font-medium cursor-pointer focus:outline-hidden"
          >
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
          </select>
          <span className="text-slate-400">
            Page {currentPage} of {totalPages}
          </span>
        </div>

        <div className="flex items-center gap-1.5 self-end sm:self-auto">
          <button
            onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
            disabled={currentPage === 1}
            className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            aria-label="Previous page"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="px-3 font-semibold text-slate-800">
            {currentPage}
          </span>
          <button
            onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
            disabled={currentPage === totalPages}
            className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            aria-label="Next page"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
