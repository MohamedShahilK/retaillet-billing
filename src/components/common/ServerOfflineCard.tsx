/**
 * @fileoverview Contextual Server Offline State Placeholder for Tables & Catalogs
 * @module components/common/ServerOfflineCard
 *
 * Requirements & Standards:
 * - Rendered inside table bodies or catalog lists when data cannot be fetched due to server being offline
 * - Prevents client confusion so they don't think their data has been erased
 */

"use client";

import React from "react";
import {
  ServerOff,
  Database,
  RefreshCw,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import { useSystemHealth } from "@/context/SystemHealthContext";
import { cn } from "@/lib/utils";

interface ServerOfflineCardProps {
  entityName?: string; // e.g. "products", "customers", "invoices"
  className?: string;
  onRetry?: () => void;
}

export function ServerOfflineCard({
  entityName = "records",
  className,
  onRetry,
}: ServerOfflineCardProps) {
  const {
    isBackendOffline,
    isDbDisconnected,
    isChecking,
    checkHealth,
    openModal,
    backendUrl,
  } = useSystemHealth();

  const handleRetry = async () => {
    await checkHealth(true);
    onRetry?.();
  };

  const isServerDown = isBackendOffline;

  return (
    <div
      className={cn(
        "py-12 px-4 flex flex-col items-center justify-center text-center max-w-lg mx-auto",
        className
      )}
    >
      <div
        className={cn(
          "w-14 h-14 rounded-2xl flex items-center justify-center mb-3.5 shadow-sm border",
          isServerDown
            ? "bg-rose-50 border-rose-200 text-rose-500"
            : "bg-amber-50 border-amber-200 text-amber-500"
        )}
      >
        {isServerDown ? (
          <ServerOff className="w-7 h-7" />
        ) : (
          <Database className="w-7 h-7" />
        )}
      </div>

      <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold mb-2">
        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
        <span>Your data is safe in storage</span>
      </div>

      <h4 className="text-base font-extrabold text-slate-800 tracking-tight">
        {isServerDown
          ? `Unable to Load ${entityName.charAt(0).toUpperCase() + entityName.slice(1)}: Backend Offline`
          : `Database Connection Needed for ${entityName.charAt(0).toUpperCase() + entityName.slice(1)}`}
      </h4>

      <p className="text-xs text-slate-500 mt-1 max-w-md leading-relaxed">
        {isServerDown
          ? `The backend server at ${backendUrl} is currently offline. Your ${entityName} are preserved in PostgreSQL and will appear here as soon as the service is running.`
          : `FastAPI is running, but PostgreSQL is temporarily disconnected. Your ${entityName} are stored safely.`}
      </p>

      <div className="flex items-center gap-2.5 mt-4">
        <button
          onClick={handleRetry}
          disabled={isChecking}
          className="px-3.5 py-2 text-xs font-semibold rounded-xl bg-orange-500 hover:bg-orange-600 text-white shadow-xs transition-all flex items-center gap-1.5 cursor-pointer active:scale-98"
        >
          <RefreshCw
            className={cn("w-3.5 h-3.5", isChecking && "animate-spin")}
          />
          <span>{isChecking ? "Testing..." : "Retry Connection"}</span>
        </button>

        <button
          onClick={openModal}
          className="px-3.5 py-2 text-xs font-semibold rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors flex items-center gap-1.5 cursor-pointer"
        >
          <Terminal className="w-3.5 h-3.5 text-slate-500" />
          <span>Start Server Guide</span>
        </button>
      </div>
    </div>
  );
}
