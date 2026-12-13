/**
 * @fileoverview Top Application Header & Action Bar for Retaillet
 * @module components/layout/Header
 */

"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Menu,
  ChevronsLeft,
  ChevronsRight,
  Search,
  Plus,
  MonitorCheck,
  Maximize,
  Minimize,
  LogOut,
  ChevronDown,
  Box,
  Receipt,
  ShoppingBag,
  Layers,
  Truck,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";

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

export function Header({
  onToggleCollapse,
  isCollapsed,
  onOpenMobile,
  onOpenCommandPalette,
  onOpenPos,
  onAddNew,
}: HeaderProps) {
  const { user, logout } = useAuth();
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isAddMenuOpen, setIsAddMenuOpen] = useState(false);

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

  const displayName =
    user?.displayName || user?.email?.split("@")[0] || "Owner";
  const initials = displayName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between h-16 px-4 md:px-6 bg-white/85 backdrop-blur-md border-b border-slate-200/70">
      {/* Left Segment: Toggle + Global Search */}
      <div className="flex items-center gap-3 md:gap-4">
        <button
          onClick={onOpenMobile}
          className="p-2 text-slate-500 rounded-lg hover:bg-slate-100 lg:hidden focus:outline-none focus:ring-2 focus:ring-indigo-500"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <button
          onClick={onToggleCollapse}
          className="hidden p-2 text-indigo-600 bg-indigo-50 rounded-lg hover:bg-indigo-100 transition-colors lg:flex items-center justify-center focus:outline-none"
          title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-label="Toggle sidebar collapse"
        >
          {isCollapsed ? (
            <ChevronsRight className="w-4 h-4" />
          ) : (
            <ChevronsLeft className="w-4 h-4" />
          )}
        </button>

        <div
          onClick={onOpenCommandPalette}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === "Enter" && onOpenCommandPalette()}
          className="flex items-center gap-2 px-3 py-1.5 text-xs text-slate-400 bg-slate-50 hover:bg-slate-100 border border-slate-200/80 rounded-xl cursor-pointer transition-all duration-150 w-40 sm:w-64 md:w-80"
        >
          <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="truncate">Search products, bills...</span>
          <span className="hidden sm:inline-flex items-center px-1.5 py-0.5 ml-auto text-[10px] font-semibold text-slate-500 bg-white border border-slate-200 rounded shadow-2xs">
            ⌘K
          </span>
        </div>
      </div>

      {/* Right Segment: Primary Actions + Fullscreen + User Profile */}
      <div className="flex items-center gap-2 sm:gap-3">
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              if (onAddNew) {
                onAddNew();
              } else {
                setIsAddMenuOpen((prev) => !prev);
              }
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 active:scale-95 rounded-xl shadow-xs shadow-indigo-600/25 transition-all"
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Add New</span>
            {!onAddNew && <ChevronDown className="w-3 h-3 opacity-80 hidden sm:inline" />}
          </button>

          {!onAddNew && isAddMenuOpen && (
            <div className="absolute right-0 mt-2 w-52 bg-white border border-slate-200 rounded-xl shadow-xl py-1.5 z-50">
              <div className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Quick Create
              </div>
              <Link
                href="/inventory/products/new"
                onClick={() => setIsAddMenuOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-indigo-600"
              >
                <Box className="w-3.5 h-3.5 text-indigo-500" />
                <span>New Product</span>
              </Link>
              <Link
                href="/billing"
                onClick={() => setIsAddMenuOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-indigo-600"
              >
                <Receipt className="w-3.5 h-3.5 text-emerald-500" />
                <span>New Bill / Invoice</span>
              </Link>
              <Link
                href="/inventory/taxonomies"
                onClick={() => setIsAddMenuOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-indigo-600"
              >
                <Layers className="w-3.5 h-3.5 text-amber-500" />
                <span>Category / Brand / Tax</span>
              </Link>
              <Link
                href="/suppliers/new"
                onClick={() => setIsAddMenuOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-indigo-600"
              >
                <Truck className="w-3.5 h-3.5 text-blue-500" />
                <span>New Supplier</span>
              </Link>
              <Link
                href="/purchases/new"
                onClick={() => setIsAddMenuOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-indigo-600"
              >
                <ShoppingBag className="w-3.5 h-3.5 text-indigo-500" />
                <span>New Purchase</span>
              </Link>
            </div>
          )}
        </div>

        <button
          onClick={onOpenPos}
          className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 active:scale-95 rounded-xl shadow-xs transition-all"
        >
          <MonitorCheck className="w-3.5 h-3.5 text-emerald-400" />
          <span>POS</span>
        </button>

        <div className="hidden md:block w-px h-6 bg-slate-200 mx-1" />

        <button
          onClick={toggleFullscreen}
          className="hidden md:flex items-center justify-center w-8 h-8 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors"
          title={isFullscreen ? "Exit Fullscreen" : "Enter Fullscreen"}
        >
          {isFullscreen ? (
            <Minimize className="w-4 h-4" />
          ) : (
            <Maximize className="w-4 h-4" />
          )}
        </button>

        {/* User Profile & Sign Out */}
        <div className="relative">
          <button
            onClick={() => setIsProfileOpen(!isProfileOpen)}
            className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-xl hover:bg-slate-100 transition-colors"
          >
            <div className="relative">
              <div className="flex items-center justify-center w-8 h-8 rounded-full bg-linear-to-tr from-indigo-500 to-violet-600 text-white font-bold text-xs ring-2 ring-slate-100 shadow-xs">
                {initials}
              </div>
              <span className="absolute bottom-0 right-0 w-2 h-2 bg-emerald-500 border-2 border-white rounded-full" />
            </div>
            <span className="hidden sm:inline text-xs font-semibold text-slate-700 max-w-28 truncate">
              {displayName}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:inline" />
          </button>

          {isProfileOpen && (
            <div className="absolute right-0 mt-2 w-56 bg-white border border-slate-200 rounded-xl shadow-xl py-1.5 z-50">
              <div className="px-3 py-2 border-b border-slate-100">
                <p className="text-xs font-semibold text-slate-800 truncate">
                  {displayName}
                </p>
                <p className="text-[11px] text-slate-400 truncate">
                  {user?.email}
                </p>
              </div>
              <button
                onClick={async () => {
                  setIsProfileOpen(false);
                  await logout();
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-left text-xs font-medium text-red-600 hover:bg-red-50 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
