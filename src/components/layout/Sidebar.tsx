/**
 * @fileoverview Main Navigation Sidebar for Retaillet Business Billing
 * @module components/layout/Sidebar
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI Standards v1.0 (STANDARDS.md)
 * - Supports responsive desktop collapse and mobile slide-out drawer
 * - Pixel-matched to Retaillet reference design with orange active pill
 *
 * @author Senior Development Team
 */

"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  LayoutDashboard,
  UserCheck,
  Users,
  Box,
  PlusSquare,
  Clock,
  TrendingDown,
  Layers,
  FolderTree,
  Award,
  Scale,
  Sliders,
  ShieldCheck,
  ScanLine,
  QrCode,
  Boxes,
  SlidersHorizontal,
  ArrowRightLeft,
  ChevronDown,
  ChevronRight,
  ShoppingBag,
  Truck,
  Building2,
  Receipt,
  FileText,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { NavGroup, NavItem } from "@/types/dashboard";
import { DEFAULT_NAV_GROUPS } from "@/constants/navigation";

/**
 * Maps icon name strings to Lucide React components
 */
const ICON_MAP: Record<string, React.ElementType> = {
  LayoutDashboard,
  UserCheck,
  Users,
  Box,
  PlusSquare,
  Clock,
  TrendingDown,
  Layers,
  FolderTree,
  Award,
  Scale,
  Sliders,
  ShieldCheck,
  ScanLine,
  QrCode,
  Boxes,
  SlidersHorizontal,
  ArrowRightLeft,
  Truck,
  Building2,
  Receipt,
  FileText,
  ShoppingBag,
};

export interface SidebarProps {
  /** Navigation groups array */
  navGroups?: NavGroup[];
  /** Whether the sidebar is collapsed in desktop view */
  isCollapsed: boolean;
  /** Mobile open state */
  isOpenMobile: boolean;
  /** Callback to close mobile drawer */
  onCloseMobile: () => void;
  /** Active route path */
  currentPath?: string;
}

/**
 * Sidebar Component
 * Features accordion menus, sticky positioning, smooth scroll, and mobile drawer overlay.
 */
export function Sidebar({
  navGroups = DEFAULT_NAV_GROUPS,
  isCollapsed,
  isOpenMobile,
  onCloseMobile,
  currentPath = "/",
}: SidebarProps) {
  // Accordion state for expandable sections like "Super Admin"
  const [expandedItems, setExpandedItems] = useState<Record<string, boolean>>({
    "Super Admin": false,
  });

  const toggleExpand = (label: string) => {
    setExpandedItems((prev) => ({
      ...prev,
      [label]: !prev[label],
    }));
  };

  const renderIcon = (iconName: string, className?: string) => {
    const IconComponent = ICON_MAP[iconName] || Box;
    return <IconComponent className={cn("w-4 h-4 shrink-0 transition-colors", className)} />;
  };

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {isOpenMobile && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-xs lg:hidden transition-opacity"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={cn(
          "fixed top-0 bottom-0 left-0 z-50 flex flex-col bg-slate-950 text-slate-300 border-r border-slate-800/80 transition-all duration-300 ease-in-out",
          // On desktop (lg+), use sticky in-flow positioning so it naturally occupies layout space without covering page content
          "lg:sticky lg:inset-auto lg:top-0 lg:h-screen lg:shrink-0 lg:z-30 lg:translate-x-0",
          // Desktop collapse widths
          isCollapsed ? "lg:w-20" : "lg:w-64",
          // Mobile drawer slide-in
          isOpenMobile
            ? "translate-x-0 w-72 shadow-2xl"
            : "-translate-x-full lg:translate-x-0"
        )}
      >
        {/* Brand Header */}
        <div className="flex items-center justify-between h-16 px-4 border-b border-slate-800/80">
          <Link href="/" className="flex items-center gap-2.5 overflow-hidden group">
            <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-500 to-violet-500 text-white shadow-md shadow-indigo-500/30 group-hover:scale-105 transition-transform shrink-0">
              <ShoppingBag className="w-5 h-5" />
            </div>
            {(!isCollapsed || isOpenMobile) && (
              <span className="font-bold text-xl tracking-tight text-white">
                Retaillet
              </span>
            )}
          </Link>

          {/* Close button on mobile */}
          <button
            onClick={onCloseMobile}
            className="p-1 text-slate-400 hover:text-white lg:hidden rounded-lg hover:bg-slate-800"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Navigation List */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6 text-sm">
          {navGroups.map((group) => (
            <div key={group.groupTitle} className="space-y-1">
              {/* Group Title */}
              {(!isCollapsed || isOpenMobile) && (
                <div className="px-3 pb-1 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                  {group.groupTitle}
                </div>
              )}

              {/* Items */}
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const isActive = currentPath === item.href;
                  const isExpanded = !!expandedItems[item.label];

                  if (item.isExpandable) {
                    return (
                      <div key={item.label} className="space-y-1">
                        <button
                          onClick={() => toggleExpand(item.label)}
                          className={cn(
                            "w-full flex items-center justify-between px-3 py-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors font-medium group",
                            isCollapsed && !isOpenMobile && "justify-center px-0"
                          )}
                          title={isCollapsed ? item.label : undefined}
                        >
                          <div className="flex items-center gap-3">
                            {renderIcon(item.iconName, "text-slate-400 group-hover:text-slate-600")}
                            {(!isCollapsed || isOpenMobile) && (
                              <span>{item.label}</span>
                            )}
                          </div>
                          {(!isCollapsed || isOpenMobile) && (
                            <ChevronRight
                              className={cn(
                                "w-3.5 h-3.5 text-slate-400 transition-transform duration-200",
                                isExpanded && "rotate-90 text-slate-600"
                              )}
                            />
                          )}
                        </button>

                        {/* Collapsible Children */}
                        {isExpanded && (!isCollapsed || isOpenMobile) && (
                          <div className="pl-9 pr-2 py-1 space-y-1 border-l-2 border-slate-100 ml-4">
                            <Link
                              href="/admin/stores"
                              className="block py-1 px-2 text-xs text-slate-500 hover:text-orange-600 hover:bg-orange-50/50 rounded-md transition-colors"
                            >
                              Store Tenants
                            </Link>
                            <Link
                              href="/admin/roles"
                              className="block py-1 px-2 text-xs text-slate-500 hover:text-orange-600 hover:bg-orange-50/50 rounded-md transition-colors"
                            >
                              Permissions & Roles
                            </Link>
                          </div>
                        )}
                      </div>
                    );
                  }

                  return (
                    <Link
                      key={item.label}
                      href={item.href}
                      className={cn(
                        "flex items-center gap-3 px-3 py-2 rounded-xl font-medium transition-all duration-150 group",
                        isCollapsed && !isOpenMobile ? "justify-center px-0" : "",
                        isActive
                          ? "bg-indigo-500/15 text-indigo-300 border border-indigo-500/25 font-semibold shadow-xs"
                          : "text-slate-400 hover:text-white hover:bg-slate-900"
                      )}
                      title={isCollapsed ? item.label : undefined}
                    >
                      {renderIcon(
                        item.iconName,
                        isActive
                          ? "text-indigo-400"
                          : "text-slate-500 group-hover:text-slate-200"
                      )}
                      {(!isCollapsed || isOpenMobile) && (
                        <span className="truncate">{item.label}</span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Footer info */}
        {(!isCollapsed || isOpenMobile) && (
          <div className="p-3 m-3 bg-slate-900/90 rounded-xl border border-slate-800 text-xs text-slate-400 flex items-center justify-between">
            <div>
              <div className="font-semibold text-slate-200">Retaillet Cloud</div>
              <div className="text-[11px] text-slate-500">Firebase Sync</div>
            </div>
            <span className="px-1.5 py-0.5 text-[10px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 rounded-md">
              v2.0
            </span>
          </div>
        )}
      </aside>
    </>
  );
}
