/**
 * @fileoverview Historical Invoices Management & Audit Ledger Page
 * @module app/invoices/page
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI Standards v1.2.0 (STANDARDS.md)
 * - Complete ledger tracking for Paid, Partially Paid, Unpaid, and Cancelled invoices
 * - Includes statutory GST tax invoice viewing, thermal receipt printing, and balance settling
 *
 * @author Senior Development Team
 */

"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  FileText,
  Plus,
  ChevronRight,
  Receipt,
  Download,
  Filter,
  ArrowLeft,
} from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Sidebar } from "@/components/layout/Sidebar";
import { InvoiceListTable } from "@/components/billing/InvoiceListTable";
import { ServerOfflineView } from "@/components/common/ServerOfflineView";
import { useSystemHealth } from "@/context/SystemHealthContext";
import { CommandPaletteModal } from "@/components/dashboard/CommandPaletteModal";
import { QuickPosModal } from "@/components/pos/QuickPosModal";
import { Invoice } from "@/types/billing-management";

export default function InvoicesPage() {
  const { isFullyConnected } = useSystemHealth();
  // --- 1. Layout State ---
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isOpenMobile, setIsOpenMobile] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isPosOpen, setIsPosOpen] = useState(false);

  // Invoices list state
  const [invoices, setInvoices] = useState<Invoice[]>([]);

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-800 antialiased font-sans">
      {/* Navigation Sidebar */}
      <Sidebar
        isCollapsed={isSidebarCollapsed}
        isOpenMobile={isOpenMobile}
        onCloseMobile={() => setIsOpenMobile(false)}
        currentPath="/invoices"
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 transition-all duration-300">
        <Header
          onToggleCollapse={() => setIsSidebarCollapsed((prev) => !prev)}
          isCollapsed={isSidebarCollapsed}
          onOpenMobile={() => setIsOpenMobile(true)}
          onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
          onOpenPos={() => setIsPosOpen(true)}
        />

        {/* Page Header / Breadcrumbs */}
        <div className="bg-white border-b border-slate-200/80 px-4 md:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
              <Link
                href="/"
                className="hover:text-orange-600 transition-colors font-medium"
              >
                Dashboard
              </Link>
              <ChevronRight className="w-3.5 h-3.5" />
              <span>Sales & Invoicing</span>
              <ChevronRight className="w-3.5 h-3.5" />
              <span className="font-bold text-slate-800">Invoices Ledger</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              Invoices & Sales Receipts
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Auditable statutory GST tax invoices, settlement records, and credit receivables.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/billing"
              className="px-4 py-2.5 text-xs font-bold text-white bg-orange-500 hover:bg-orange-600 rounded-xl shadow-xs hover:shadow-orange-500/25 flex items-center gap-2 transition-all active:scale-98"
            >
              <Receipt className="w-4 h-4" />
              <span>Open Billing Terminal</span>
            </Link>
          </div>
        </div>

        {/* Content Container */}
        {!isFullyConnected ? (
          <ServerOfflineView pageTitle="Invoices Ledger" />
        ) : (
          <main className="flex-1 p-4 md:p-6 overflow-y-auto">
            <div className="max-w-7xl mx-auto">
              <InvoiceListTable
                invoices={invoices}
                onUpdateInvoices={(updated) => setInvoices(updated)}
              />
            </div>
          </main>
        )}
      </div>

      {/* Global Command Palette */}
      <CommandPaletteModal
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        onOpenPos={() => setIsPosOpen(true)}
      />

      {/* Quick POS Modal */}
      <QuickPosModal
        isOpen={isPosOpen}
        onClose={() => setIsPosOpen(false)}
      />
    </div>
  );
}
