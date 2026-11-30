/**
 * @fileoverview Main POS Billing Terminal & Register Page
 * @module app/billing/page
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI Standards v1.2.0 (STANDARDS.md)
 * - Complete split-screen POS checkout with statutory GST, HSN summary, and multiple tenders
 * - Fully responsive with desktop sidebar navigation and mobile drawers
 *
 * @author Senior Development Team
 */

"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Receipt,
  FileText,
  ChevronRight,
  Sparkles,
  ArrowLeft,
  Building2,
  Sliders,
} from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Sidebar } from "@/components/layout/Sidebar";
import { BillingTerminal } from "@/components/billing/BillingTerminal";
import { ServerOfflineView } from "@/components/common/ServerOfflineView";
import { useSystemHealth } from "@/context/SystemHealthContext";
import { CommandPaletteModal } from "@/components/dashboard/CommandPaletteModal";
import { QuickPosModal } from "@/components/pos/QuickPosModal";
import { Invoice } from "@/types/billing-management";

export default function BillingPage() {
  const { isFullyConnected } = useSystemHealth();
  // --- 1. Layout State ---
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isOpenMobile, setIsOpenMobile] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isPosOpen, setIsPosOpen] = useState(false);

  // Success toast or notification
  const [lastCreatedInvoice, setLastCreatedInvoice] = useState<Invoice | null>(
    null
  );

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 text-slate-800 antialiased font-sans">
      {/* Responsive Navigation Sidebar */}
      <Sidebar
        isCollapsed={isSidebarCollapsed}
        isOpenMobile={isOpenMobile}
        onCloseMobile={() => setIsOpenMobile(false)}
        currentPath="/billing"
      />

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden transition-all duration-300">
        <Header
          onToggleCollapse={() => setIsSidebarCollapsed((prev) => !prev)}
          isCollapsed={isSidebarCollapsed}
          onOpenMobile={() => setIsOpenMobile(true)}
          onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
          onOpenPos={() => setIsPosOpen(true)}
        />

        {/* Page Sub-header / Breadcrumbs */}
        <div className="bg-white border-b border-slate-200/80 px-4 md:px-6 py-2.5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Link
              href="/"
              className="hover:text-orange-600 transition-colors font-medium"
            >
              Dashboard
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span>Sales & Invoicing</span>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="font-bold text-slate-800">Billing Register</span>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/invoices"
              className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg flex items-center gap-1.5 transition-colors"
            >
              <FileText className="w-3.5 h-3.5 text-slate-500" />
              <span>Invoices Ledger</span>
            </Link>
          </div>
        </div>

        {/* Primary Interactive Billing Terminal */}
        {!isFullyConnected ? (
          <ServerOfflineView pageTitle="POS Billing Register" />
        ) : (
          <main className="flex-1 overflow-hidden">
            <BillingTerminal
              onInvoiceCreated={(inv) => setLastCreatedInvoice(inv)}
            />
          </main>
        )}
      </div>

      {/* Global Command Palette */}
      <CommandPaletteModal
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        onOpenPos={() => setIsPosOpen(true)}
      />

      {/* Quick POS Modal (from Header CTA) */}
      <QuickPosModal
        isOpen={isPosOpen}
        onClose={() => setIsPosOpen(false)}
      />
    </div>
  );
}
