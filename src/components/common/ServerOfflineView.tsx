/**
 * @fileoverview Full-Screen Server Offline Replacement View
 * @module components/common/ServerOfflineView
 *
 * Requirements & Standards:
 * - When the backend server or database is offline, this view replaces the main content of pages
 * - Clearly explains what is happening: Backend Server is Offline / Unreachable
 * - Reassures clients that their data is stored safely in PostgreSQL and NOT lost or erased
 * - Provides live connection retry action
 * - Clean, professional UI without any technical "how to start server" developer commands
 */

"use client";

import React from "react";
import {
  ServerOff,
  Database,
  RefreshCw,
  ShieldCheck,
  AlertCircle,
  WifiOff,
} from "lucide-react";
import { useSystemHealth } from "@/context/SystemHealthContext";
import { cn } from "@/lib/utils";

interface ServerOfflineViewProps {
  pageTitle?: string;
  className?: string;
  onRetry?: () => void;
}

export function ServerOfflineView({
  pageTitle,
  className,
  onRetry,
}: ServerOfflineViewProps) {
  const {
    isBackendOffline,
    isDbDisconnected,
    isChecking,
    checkHealth,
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
        "flex-1 flex items-center justify-center p-6 md:p-12 min-h-[60vh] w-full",
        className
      )}
    >
      <div className="w-full max-w-xl mx-auto bg-white rounded-3xl border border-slate-200/90 shadow-xl shadow-slate-200/50 p-8 md:p-10 text-center animate-in fade-in zoom-in-98 duration-200">
        {/* Status Icon */}
        <div className="relative mx-auto w-20 h-20 mb-6">
          <div
            className={cn(
              "w-20 h-20 rounded-3xl flex items-center justify-center border-2 transition-all",
              isServerDown
                ? "bg-rose-50 border-rose-200 text-rose-500 shadow-lg shadow-rose-500/10"
                : "bg-amber-50 border-amber-200 text-amber-500 shadow-lg shadow-amber-500/10"
            )}
          >
            {isServerDown ? (
              <ServerOff className="w-10 h-10" />
            ) : (
              <Database className="w-10 h-10" />
            )}
          </div>
          <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-white shadow-md border border-slate-100">
            <span
              className={cn(
                "h-3 w-3 rounded-full animate-ping opacity-75",
                isServerDown ? "bg-rose-500" : "bg-amber-500"
              )}
            />
            <span
              className={cn(
                "absolute h-3 w-3 rounded-full",
                isServerDown ? "bg-rose-500" : "bg-amber-500"
              )}
            />
          </span>
        </div>

        {/* Reassurance Badge */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold mb-4 shadow-2xs">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>Your Data Is Safe & Preserved in Storage</span>
        </div>

        {/* Heading */}
        <h2 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
          {isServerDown
            ? "Server Temporarily Offline"
            : "Database Connection Interrupted"}
        </h2>

        {/* Page Context */}
        {pageTitle && (
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mt-1">
            Section: {pageTitle}
          </p>
        )}

        {/* Clear Explanation */}
        <p className="text-sm text-slate-600 mt-4 leading-relaxed max-w-md mx-auto">
          {isServerDown ? (
            <>
              The application backend server is currently unreachable.
              All your records, invoices, stock movements, and customer accounts
              remain securely stored. They will automatically load here once
              the connection is restored.
            </>
          ) : (
            <>
              Unable to reach Cloud Firestore. Check your internet connection and try again.
              currently waiting. No records have been deleted or modified.
            </>
          )}
        </p>

        {/* Reassurance Details Card */}
        <div className="mt-6 p-4 rounded-2xl bg-slate-50 border border-slate-200/80 text-left space-y-2.5">
          <div className="flex items-start gap-3">
            <div className="w-2 h-2 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
            <div className="text-xs text-slate-700 leading-normal">
              <span className="font-bold text-slate-900">Zero Data Loss: </span>
              Your database has not lost any information. This is solely a connection issue between the frontend interface and the server.
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-2 h-2 rounded-full bg-orange-500 mt-1.5 shrink-0" />
            <div className="text-xs text-slate-700 leading-normal">
              <span className="font-bold text-slate-900">Automatic Recovery: </span>
              The system automatically checks for server availability in the background and will refresh as soon as the service responds.
            </div>
          </div>
        </div>

        {/* Retry Button */}
        <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            onClick={handleRetry}
            disabled={isChecking}
            className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-sm shadow-md shadow-orange-500/25 transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-98 disabled:opacity-60"
          >
            <RefreshCw
              className={cn("w-4 h-4", isChecking && "animate-spin")}
            />
            <span>{isChecking ? "Checking Connection..." : "Retry Connection Now"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
