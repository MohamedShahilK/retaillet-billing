/**
 * @fileoverview Command Palette Search Modal (⌘K / Ctrl+K)
 * @module components/dashboard/CommandPaletteModal
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI Standards v1.0 (STANDARDS.md)
 * - Accessible global keyboard shortcut listener and fast navigation
 *
 * @author Senior Development Team
 */

"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  X,
  Box,
  Receipt,
  User,
  MonitorCheck,
  PlusCircle,
  TrendingDown,
  ArrowRight,
  Truck,
  FileText,
  Users,
} from "lucide-react";

export interface CommandPaletteModalProps {
  /** Whether the palette is open */
  isOpen: boolean;
  /** Close callback */
  onClose: () => void;
  /** POS trigger */
  onOpenPos?: () => void;
}

interface CommandItem {
  id: string;
  category: "Actions" | "Products" | "Pages";
  title: string;
  subtitle?: string;
  icon: React.ElementType;
  action: () => void;
}

/**
 * Command Palette Component
 */
export function CommandPaletteModal({
  isOpen,
  onClose,
  onOpenPos,
}: CommandPaletteModalProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");

  // Keyboard shortcut listener for Esc key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const COMMANDS: CommandItem[] = [
    {
      id: "act-pos",
      category: "Actions",
      title: "Launch Point of Sale (POS)",
      subtitle: "Open quick billing register",
      icon: MonitorCheck,
      action: () => {
        onClose();
        if (onOpenPos) {
          onOpenPos();
        } else {
          router.push("/billing");
        }
      },
    },
    {
      id: "act-add",
      category: "Actions",
      title: "Create New Product",
      subtitle: "Add item with SKU, pricing, and barcode",
      icon: PlusCircle,
      action: () => {
        onClose();
        alert("Navigating to Create Product...");
      },
    },
    {
      id: "prod-iphone",
      category: "Products",
      title: "Apple iPhone 15 128GB",
      subtitle: "SKU: IPH15-128 &bull; Low Stock: 4 remaining",
      icon: Box,
      action: () => {
        onClose();
        alert("Inspecting Apple iPhone 15...");
      },
    },
    {
      id: "prod-tv",
      category: "Products",
      title: "Samsung 65' 4K OLED TV",
      subtitle: "SKU: SAM-TV65 &bull; In Stock: 12 units",
      icon: Box,
      action: () => {
        onClose();
        alert("Inspecting Samsung TV...");
      },
    },
    {
      id: "page-billing",
      category: "Pages",
      title: "Billing Terminal (POS)",
      subtitle: "Full-screen POS register with statutory GST engine & tender",
      icon: Receipt,
      action: () => {
        onClose();
        router.push("/billing");
      },
    },
    {
      id: "page-invoices",
      category: "Pages",
      title: "Invoices & Sales Ledger",
      subtitle: "Audit historical invoices, payments, and printable receipts",
      icon: FileText,
      action: () => {
        onClose();
        router.push("/invoices");
      },
    },
    {
      id: "page-customers",
      category: "Pages",
      title: "Customer & CRM Management",
      subtitle: "Customer profiles, credit limits, and accounts receivable ledger",
      icon: Users,
      action: () => {
        onClose();
        router.push("/customers");
      },
    },
    {
      id: "page-low-stock",
      category: "Pages",
      title: "Low Stocks Audit",
      subtitle: "View items requiring immediate replenishment",
      icon: TrendingDown,
      action: () => {
        onClose();
        router.push("/inventory/products");
      },
    },
    {
      id: "page-suppliers",
      category: "Pages",
      title: "Supplier & AP Management",
      subtitle: "Procurement vendors, GSTINs, and accounts payable ledger",
      icon: Truck,
      action: () => {
        onClose();
        router.push("/suppliers");
      },
    },
  ];

  const filtered = COMMANDS.filter(
    (c) =>
      c.title.toLowerCase().includes(query.toLowerCase()) ||
      (c.subtitle && c.subtitle.toLowerCase().includes(query.toLowerCase()))
  );

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col">
        {/* Search Input Bar */}
        <div className="flex items-center px-4 py-3.5 border-b border-slate-200">
          <Search className="w-5 h-5 text-slate-400 shrink-0 mr-3" />
          <input
            type="text"
            placeholder="Type a command, search products, or jump to page..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoFocus
            className="w-full text-sm text-slate-800 placeholder-slate-400 focus:outline-none bg-transparent"
          />
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 ml-2"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Results List */}
        <div className="max-h-80 overflow-y-auto p-2 divide-y divide-slate-100">
          {filtered.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">
              No results found for &ldquo;{query}&rdquo;
            </div>
          ) : (
            filtered.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={item.action}
                  className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-slate-50 transition-colors text-left group"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-slate-100 group-hover:bg-orange-50 group-hover:text-orange-600 text-slate-500 transition-colors">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-slate-800 group-hover:text-orange-600 transition-colors">
                        {item.title}
                      </div>
                      {item.subtitle && (
                        <div
                          className="text-[11px] text-slate-400"
                          dangerouslySetInnerHTML={{ __html: item.subtitle }}
                        />
                      )}
                    </div>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-orange-500 group-hover:translate-x-0.5 transition-all" />
                </button>
              );
            })
          )}
        </div>

        {/* Footer info */}
        <div className="px-4 py-2 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
          <span>Navigation: &uarr; &darr; &bull; Select: Enter</span>
          <span>Close: Esc</span>
        </div>
      </div>
    </div>
  );
}
