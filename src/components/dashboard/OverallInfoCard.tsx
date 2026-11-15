/**
 * @fileoverview Overall Information Summary Card
 * @module components/dashboard/OverallInfoCard
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI Standards v1.0 (STANDARDS.md)
 * - 3-column micro stats for Suppliers, Customers, and Orders
 * - Exact icons, colors, and layout from Retaillet design
 *
 * @author Senior Development Team
 */

"use client";

import React from "react";
import { Info, User, Users, ShoppingCart } from "lucide-react";
import { OverallInformation } from "@/types/dashboard";

export interface OverallInfoCardProps {
  /** Aggregated operational counts */
  info: OverallInformation;
}

/**
 * Overall Information Card Component
 */
export function OverallInfoCard({ info }: OverallInfoCardProps) {
  return (
    <div className="p-5 md:p-6 bg-white border border-slate-200/80 rounded-2xl shadow-2xs flex flex-col justify-between">
      {/* Header */}
      <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
        <div className="flex items-center justify-center w-6 h-6 rounded-full bg-blue-50 text-blue-500">
          <Info className="w-3.5 h-3.5" />
        </div>
        <h3 className="font-bold text-slate-800 text-base">Overall Information</h3>
      </div>

      {/* 3 Metric Blocks */}
      <div className="grid grid-cols-3 gap-2 sm:gap-4 py-4 text-center">
        {/* Suppliers */}
        <div className="flex flex-col items-center p-3 rounded-xl hover:bg-slate-50 transition-colors">
          <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-blue-50 text-blue-600 mb-2 shadow-2xs">
            <User className="w-5 h-5" />
          </div>
          <span className="text-xs text-slate-400 font-medium">Suppliers</span>
          <span className="text-lg md:text-xl font-bold text-slate-800 mt-0.5">
            {info.suppliers.toLocaleString()}
          </span>
        </div>

        {/* Customers */}
        <div className="flex flex-col items-center p-3 rounded-xl hover:bg-slate-50 transition-colors">
          <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-orange-50 text-orange-600 mb-2 shadow-2xs">
            <Users className="w-5 h-5" />
          </div>
          <span className="text-xs text-slate-400 font-medium">Customer</span>
          <span className="text-lg md:text-xl font-bold text-slate-800 mt-0.5">
            {info.customers.toLocaleString()}
          </span>
        </div>

        {/* Orders */}
        <div className="flex flex-col items-center p-3 rounded-xl hover:bg-slate-50 transition-colors">
          <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-teal-50 text-teal-600 mb-2 shadow-2xs">
            <ShoppingCart className="w-5 h-5" />
          </div>
          <span className="text-xs text-slate-400 font-medium">Orders</span>
          <span className="text-lg md:text-xl font-bold text-slate-800 mt-0.5">
            {info.orders.toLocaleString()}
          </span>
        </div>
      </div>
    </div>
  );
}
