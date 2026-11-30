/**
 * @fileoverview Global Server Status Banner
 * @module components/common/ServerStatusBanner
 *
 * Requirements & Standards:
 * - Alerts users when backend server or PostgreSQL database is disconnected
 * - Reassures users that data is safe in storage and NOT deleted
 * - Provides one-click retry and troubleshooting modal trigger
 */

"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  ServerOff,
  Database,
  RefreshCw,
  ShieldCheck,
  ChevronRight,
  X,
  Terminal,
} from "lucide-react";
import { useSystemHealth } from "@/context/SystemHealthContext";
import { cn } from "@/lib/utils";

export function ServerStatusBanner() {
  const {
    isBackendOffline,
    isDbDisconnected,
    isChecking,
    checkHealth,
    openModal,
    backendUrl,
    health,
  } = useSystemHealth();

  const [isDismissed, setIsDismissed] = useState(false);

  // If fully connected or still initial probe, don't show error banner
  if ((!isBackendOffline && !isDbDisconnected) || isDismissed) {
    return null;
  }

  const isBackendDown = isBackendOffline;

  return (
    <div
      role="alert"
      className={cn(
        "relative z-40 border-b text-xs sm:text-sm px-4 py-2.5 transition-all animate-in slide-in-from-top duration-200",
        isBackendDown
          ? "bg-rose-50 border-rose-200 text-rose-900"
          : "bg-amber-50 border-amber-200 text-amber-900"
      )}
    >
      <div className="max-w-[1600px] mx-auto flex flex-col md:flex-row md:items-center justify-between gap-2.5">
        {/* Left Side: Status Icon & Explanation */}
        <div className="flex items-start md:items-center gap-2.5">
          <div
            className={cn(
              "p-1.5 rounded-lg shrink-0 mt-0.5 md:mt-0 shadow-2xs",
              isBackendDown ? "bg-rose-100 text-rose-600" : "bg-amber-100 text-amber-600"
            )}
          >
            {isBackendDown ? (
              <ServerOff className="w-4 h-4" />
            ) : (
              <Database className="w-4 h-4" />
            )}
          </div>

          <div className="space-y-0.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-bold tracking-tight">
                {isBackendDown
                  ? "FastAPI Backend Server Offline"
                  : "PostgreSQL Database Disconnected"}
              </span>
              <span
                className={cn(
                  "px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide rounded-full border",
                  isBackendDown
                    ? "bg-rose-100/80 border-rose-300 text-rose-700"
                    : "bg-amber-100/80 border-amber-300 text-amber-800"
                )}
              >
                {isBackendDown ? "Server Issue" : "Database Needed"}
              </span>

              {/* Data Safety Badge */}
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                <ShieldCheck className="w-3 h-3 text-emerald-600" />
                <span>Your data is safe in storage</span>
              </span>
            </div>

            <p className="text-[11px] sm:text-xs text-slate-600 leading-normal">
              {isBackendDown ? (
                <>
                  Cannot reach FastAPI at{" "}
                  <code className="font-mono bg-white/80 px-1 py-0.5 rounded border border-rose-200 text-rose-800 font-semibold text-[11px]">
                    {backendUrl}
                  </code>
                  . Existing products, customers, and invoices will display as soon as the server is running.
                </>
              ) : (
                <>
                  FastAPI is running, but cannot connect to PostgreSQL on port 5432.
                  {health?.databaseError && (
                    <span className="block mt-0.5 font-mono text-[10px] text-amber-800 truncate max-w-xl">
                      {health.databaseError}
                    </span>
                  )}
                </>
              )}
            </p>
          </div>
        </div>

        {/* Right Side: Quick Action CTAs */}
        <div className="flex items-center gap-2 self-end md:self-auto shrink-0">
          {/* Retry Connection Button */}
          <button
            onClick={() => checkHealth(true)}
            disabled={isChecking}
            className={cn(
              "px-3 py-1.5 text-xs font-semibold rounded-lg shadow-2xs border transition-all flex items-center gap-1.5 cursor-pointer active:scale-98",
              isBackendDown
                ? "bg-white hover:bg-rose-50/50 border-rose-200 text-rose-700"
                : "bg-white hover:bg-amber-50/50 border-amber-200 text-amber-800"
            )}
          >
            <RefreshCw
              className={cn("w-3.5 h-3.5", isChecking && "animate-spin text-rose-600")}
            />
            <span>{isChecking ? "Checking..." : "Retry Connection"}</span>
          </button>

          {/* Diagnostic Guide Modal Button */}
          <button
            onClick={openModal}
            className={cn(
              "px-3 py-1.5 text-xs font-bold text-white rounded-lg shadow-xs transition-all flex items-center gap-1 cursor-pointer active:scale-98",
              isBackendDown
                ? "bg-rose-600 hover:bg-rose-700 shadow-rose-600/20"
                : "bg-amber-600 hover:bg-amber-700 shadow-amber-600/20"
            )}
          >
            <Terminal className="w-3.5 h-3.5" />
            <span>How to Start Server</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>

          {/* Dismiss button */}
          <button
            onClick={() => setIsDismissed(true)}
            className="p-1 text-slate-400 hover:text-slate-600 rounded-md transition-colors"
            title="Dismiss banner"
            aria-label="Dismiss banner"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
