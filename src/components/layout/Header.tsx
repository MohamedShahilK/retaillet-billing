/**
 * @fileoverview Top Application Header & Action Bar for Retaillet
 * @module components/layout/Header
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI Standards v1.0 (STANDARDS.md)
 * - Complete matching of the reference design top-bar
 * - Responsive triggers for mobile drawer and keyboard command palette
 *
 * @author Senior Development Team
 */

"use client";

import React, { useState } from "react";
import {
  Menu,
  ChevronsLeft,
  ChevronsRight,
  Search,
  Plus,
  Store,
  ChevronDown,
  MonitorCheck,
  Maximize,
  Bell,
  Mail,
  Settings,
  Check,
  Server,
  AlertTriangle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useSystemHealth } from "@/context/SystemHealthContext";

export interface HeaderProps {
  /** Sidebar collapse toggle callback */
  onToggleCollapse: () => void;
  /** Whether sidebar is collapsed in desktop */
  isCollapsed: boolean;
  /** Mobile menu toggle */
  onOpenMobile: () => void;
  /** Command palette trigger */
  onOpenCommandPalette: () => void;
  /** Open POS modal trigger */
  onOpenPos: () => void;
  /** Open Add New modal/action */
  onAddNew?: () => void;
}

/**
 * Top Application Header Component
 */
export function Header({
  onToggleCollapse,
  isCollapsed,
  onOpenMobile,
  onOpenCommandPalette,
  onOpenPos,
  onAddNew,
}: HeaderProps) {
  const { isFullyConnected, isBackendOffline, isDbDisconnected, openModal } = useSystemHealth();
  // Store switcher state
  const [activeStore, setActiveStore] = useState("Freshmart");
  const [isStoreDropdownOpen, setIsStoreDropdownOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const STORES = [
    { id: "freshmart", name: "Freshmart", branch: "Main Outlet" },
    { id: "downtown", name: "Retaillet Downtown", branch: "Express Store" },
    { id: "warehouse-1", name: "Central Warehouse", branch: "Logistics Hub" },
  ];

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
      setIsFullscreen(false);
    }
  };

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between h-16 px-4 md:px-6 bg-white border-b border-slate-200/80 shadow-xs">
      {/* Left Segment: Toggle + Global Search */}
      <div className="flex items-center gap-3 md:gap-4">
        {/* Mobile Hamburger */}
        <button
          onClick={onOpenMobile}
          className="p-2 text-slate-500 rounded-lg hover:bg-slate-100 lg:hidden focus:outline-none focus:ring-2 focus:ring-orange-500"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Desktop Collapse Button (<< / >>) */}
        <button
          onClick={onToggleCollapse}
          className="hidden p-2 text-orange-500 bg-orange-50 rounded-lg hover:bg-orange-100 transition-colors lg:flex items-center justify-center focus:outline-none"
          title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-label="Toggle sidebar collapse"
        >
          {isCollapsed ? (
            <ChevronsRight className="w-4 h-4" />
          ) : (
            <ChevronsLeft className="w-4 h-4" />
          )}
        </button>

        {/* Global Search Bar (with ⌘K / Ctrl+K trigger) */}
        <div
          onClick={onOpenCommandPalette}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === "Enter" && onOpenCommandPalette()}
          className="flex items-center gap-2 px-3 py-1.5 text-xs text-slate-400 bg-slate-50 hover:bg-slate-100 border border-slate-200/80 rounded-xl cursor-pointer transition-all duration-150 w-36 sm:w-60 md:w-72"
        >
          <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="truncate">Search products, bills...</span>
          <span className="hidden sm:inline-flex items-center px-1.5 py-0.5 ml-auto text-[10px] font-semibold text-slate-500 bg-white border border-slate-200 rounded shadow-2xs">
            ⌘K
          </span>
        </div>
      </div>

      {/* Right Segment: Store Switcher + Primary Actions + Tool Icons + Profile */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* System Health Status Badge */}
        <button
          onClick={openModal}
          className={cn(
            "flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-full border transition-all cursor-pointer shadow-2xs",
            isFullyConnected
              ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
              : isBackendOffline
              ? "bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100 animate-pulse"
              : "bg-orange-50 text-orange-800 border-orange-300 hover:bg-orange-100"
          )}
          title="Click to view System Diagnostics & Server Connection details"
        >
          <span className="relative flex h-2 w-2">
            {isFullyConnected ? (
              <>
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </>
            ) : (
              <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
            )}
          </span>
          <span className="hidden xl:inline font-semibold">
            {isFullyConnected
              ? "System Online"
              : isBackendOffline
              ? "Backend Offline (Data Safe)"
              : "DB Waiting"}
          </span>
          <span className="inline xl:hidden font-semibold">
            {isFullyConnected ? "Online" : "Offline"}
          </span>
        </button>

        {/* Multi-Store Switcher Dropdown */}
        <div className="relative">
          <button
            onClick={() => setIsStoreDropdownOpen(!isStoreDropdownOpen)}
            className="hidden sm:flex items-center gap-2 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200/80 rounded-xl transition-colors"
          >
            <div className="flex items-center justify-center w-5 h-5 rounded-md bg-amber-100 text-amber-700">
              <Store className="w-3 h-3" />
            </div>
            <span>{activeStore}</span>
            <ChevronDown className="w-3 h-3 text-slate-400" />
          </button>

          {/* Store Switcher Popover */}
          {isStoreDropdownOpen && (
            <div className="absolute right-0 mt-2 w-56 bg-white border border-slate-200 rounded-xl shadow-xl py-1.5 z-50 animate-in fade-in zoom-in-95 duration-150">
              <div className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Select Active Branch
              </div>
              {STORES.map((s) => (
                <button
                  key={s.id}
                  onClick={() => {
                    setActiveStore(s.name);
                    setIsStoreDropdownOpen(false);
                  }}
                  className="w-full flex items-center justify-between px-3 py-2 text-left text-xs hover:bg-slate-50 transition-colors"
                >
                  <div>
                    <div className="font-medium text-slate-800">{s.name}</div>
                    <div className="text-[10px] text-slate-400">{s.branch}</div>
                  </div>
                  {activeStore === s.name && (
                    <Check className="w-4 h-4 text-orange-500" />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Primary Action 1: + Add New (Orange) */}
        <button
          onClick={onAddNew}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-orange-500 hover:bg-orange-600 active:scale-95 rounded-xl shadow-xs shadow-orange-500/20 transition-all cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Add New</span>
        </button>

        {/* Primary Action 2: POS Button (Dark Navy) */}
        <button
          onClick={onOpenPos}
          className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#1E293B] hover:bg-[#0F172A] active:scale-95 rounded-xl shadow-xs transition-all cursor-pointer"
        >
          <MonitorCheck className="w-3.5 h-3.5 text-emerald-400" />
          <span>POS</span>
        </button>

        {/* Vertical Divider */}
        <div className="hidden md:block w-px h-6 bg-slate-200 mx-1" />

        {/* Utility Icon: Country Flag / Localization */}
        <button
          className="hidden md:flex items-center justify-center w-8 h-8 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors"
          title="Locale: United States (USD)"
        >
          <span className="text-sm">🇺🇸</span>
        </button>

        {/* Utility Icon: Fullscreen */}
        <button
          onClick={toggleFullscreen}
          className="hidden md:flex items-center justify-center w-8 h-8 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors"
          title={isFullscreen ? "Exit Fullscreen" : "Enter Fullscreen"}
        >
          <Maximize className="w-4 h-4" />
        </button>

        {/* Utility Icon: Notifications with Unread Badge (01) */}
        <div className="relative">
          <button
            className="flex items-center justify-center w-8 h-8 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors"
            title="Notifications"
          >
            <Bell className="w-4 h-4" />
          </button>
          <span className="absolute top-1 right-1 flex items-center justify-center w-4 h-4 text-[10px] font-bold text-white bg-red-500 rounded-full ring-2 ring-white">
            01
          </span>
        </div>

        {/* Utility Icon: Messages */}
        <button
          className="hidden sm:flex items-center justify-center w-8 h-8 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors"
          title="Messages"
        >
          <Mail className="w-4 h-4" />
        </button>

        {/* Utility Icon: Settings */}
        <button
          className="hidden sm:flex items-center justify-center w-8 h-8 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors"
          title="Settings"
        >
          <Settings className="w-4 h-4" />
        </button>

        {/* Admin Avatar Profile */}
        <div className="flex items-center gap-2 pl-1 cursor-pointer group">
          <div className="relative">
            <div className="flex items-center justify-center w-8 h-8 rounded-full bg-linear-to-tr from-orange-400 to-amber-500 text-white font-bold text-xs ring-2 ring-slate-100 shadow-xs">
              AD
            </div>
            <span className="absolute bottom-0 right-0 w-2 h-2 bg-emerald-500 border-2 border-white rounded-full" />
          </div>
        </div>
      </div>
    </header>
  );
}
