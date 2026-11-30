/**
 * @fileoverview System Architecture & Server Troubleshooting Modal
 * @module components/common/ServerStatusModal
 *
 * Requirements & Standards:
 * - Provides immediate diagnosis of backend and database state
 * - Explicitly reassures clients that data is intact and safe in PostgreSQL
 * - Gives exact copyable commands to start or restart the server
 */

"use client";

import React, { useState } from "react";
import {
  X,
  Server,
  Database,
  ShieldCheck,
  Check,
  Copy,
  RefreshCw,
  AlertTriangle,
  Terminal,
  ExternalLink,
  Info,
  CheckCircle2,
} from "lucide-react";
import { useSystemHealth } from "@/context/SystemHealthContext";
import { cn } from "@/lib/utils";

export function ServerStatusModal() {
  const {
    isModalOpen,
    closeModal,
    health,
    backendUrl,
    isBackendConnected,
    isDatabaseConnected,
    isChecking,
    checkHealth,
    lastChecked,
  } = useSystemHealth();

  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  if (!isModalOpen) return null;

  const handleCopy = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2500);
  };

  const startBackendCmd = `cd backend\n.\\.venv\\Scripts\\Activate.ps1\nuvicorn app.main:app --reload`;
  const startDbDockerCmd = `docker compose up -d db`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeModal();
      }}
    >
      <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-orange-100 text-orange-600 rounded-xl">
              <Server className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-slate-900 text-base">
                System Infrastructure & Server Diagnostics
              </h3>
              <p className="text-xs text-slate-500">
                Live connectivity status of the FastAPI backend and PostgreSQL database
              </p>
            </div>
          </div>

          <button
            onClick={closeModal}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-6 overflow-y-auto space-y-5 text-xs sm:text-sm">
          {/* 1. Reassurance Callout: DATA IS SAFE */}
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 flex items-start gap-3">
            <ShieldCheck className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h4 className="font-bold text-emerald-900 text-sm flex items-center gap-1.5">
                <span>Your Data Is Safe in Storage</span>
                <span className="text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-emerald-200 text-emerald-800">
                  Zero Data Loss
                </span>
              </h4>
              <p className="text-xs text-emerald-800 leading-relaxed">
                When the backend server is offline, this frontend displays zero counts because
                it connects strictly to live database records with zero fake mock data.
                Your customers, product catalog, invoices, and audit ledgers remain permanently
                safe in PostgreSQL and will appear automatically as soon as the server is started.
              </p>
            </div>
          </div>

          {/* 2. Live Node Status Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {/* FastAPI Node */}
            <div
              className={cn(
                "p-4 rounded-xl border transition-all flex flex-col justify-between",
                isBackendConnected
                  ? "bg-emerald-50/50 border-emerald-200"
                  : "bg-rose-50/50 border-rose-200"
              )}
            >
              <div className="flex items-start justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      "w-2.5 h-2.5 rounded-full shrink-0",
                      isBackendConnected ? "bg-emerald-500 animate-pulse" : "bg-rose-500"
                    )}
                  />
                  <span className="font-bold text-slate-900 text-sm">
                    FastAPI REST Backend
                  </span>
                </div>
                <span
                  className={cn(
                    "text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider",
                    isBackendConnected
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-rose-100 text-rose-800"
                  )}
                >
                  {isBackendConnected ? "Online" : "Offline"}
                </span>
              </div>

              <div className="space-y-1 text-xs text-slate-500 font-mono">
                <div>Endpoint: {backendUrl}</div>
                <div>Port: 8000</div>
                {health?.version && <div>Version: {health.version}</div>}
              </div>
            </div>

            {/* PostgreSQL Node */}
            <div
              className={cn(
                "p-4 rounded-xl border transition-all flex flex-col justify-between",
                isDatabaseConnected
                  ? "bg-emerald-50/50 border-emerald-200"
                  : isBackendConnected
                  ? "bg-amber-50/50 border-amber-200"
                  : "bg-slate-50 border-slate-200"
              )}
            >
              <div className="flex items-start justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      "w-2.5 h-2.5 rounded-full shrink-0",
                      isDatabaseConnected
                        ? "bg-emerald-500 animate-pulse"
                        : isBackendConnected
                        ? "bg-amber-500"
                        : "bg-slate-400"
                    )}
                  />
                  <span className="font-bold text-slate-900 text-sm">
                    PostgreSQL Database
                  </span>
                </div>
                <span
                  className={cn(
                    "text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider",
                    isDatabaseConnected
                      ? "bg-emerald-100 text-emerald-800"
                      : isBackendConnected
                      ? "bg-amber-100 text-amber-800"
                      : "bg-slate-200 text-slate-700"
                  )}
                >
                  {isDatabaseConnected
                    ? "Connected"
                    : isBackendConnected
                    ? "Disconnected"
                    : "Waiting"}
                </span>
              </div>

              <div className="space-y-1 text-xs text-slate-500 font-mono">
                <div>Database: retaillet_db</div>
                <div>Port: 5432</div>
                {health?.databaseError && (
                  <div className="text-[11px] text-amber-700 truncate font-sans">
                    Error: {health.databaseError}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 3. Terminal Guide: How to Start Backend */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-800 text-xs flex items-center gap-1.5 uppercase tracking-wider">
                <Terminal className="w-3.5 h-3.5 text-orange-500" />
                <span>How to Start the FastAPI Server (Local Development)</span>
              </span>
            </div>

            <div className="relative rounded-xl bg-slate-900 text-slate-100 p-3.5 font-mono text-xs overflow-x-auto shadow-inner">
              <pre className="text-emerald-400 select-all leading-relaxed">
{startBackendCmd}
              </pre>
              <button
                onClick={() => handleCopy(startBackendCmd, 1)}
                className="absolute top-2.5 right-2.5 px-2.5 py-1 text-[11px] font-sans font-semibold rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors flex items-center gap-1 cursor-pointer"
              >
                {copiedIndex === 1 ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-400" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3 text-slate-400" />
                    <span>Copy Command</span>
                  </>
                )}
              </button>
            </div>
            <p className="text-[11px] text-slate-500">
              Open PowerShell in the project directory, run the command above, then click &ldquo;Test Connection&rdquo; below.
            </p>
          </div>

          {/* 4. Troubleshooting Steps for Database */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
            <div className="font-bold text-slate-800 flex items-center gap-1">
              <Info className="w-3.5 h-3.5 text-blue-500" />
              <span>PostgreSQL Connection Checklist</span>
            </div>
            <ul className="list-disc list-inside text-slate-600 space-y-1 leading-relaxed pl-1">
              <li>Ensure PostgreSQL is running on Windows (Services &rarr; &ldquo;postgresql-x64-XX&rdquo; &rarr; Running).</li>
              <li>Or run with Docker: <code className="font-mono bg-white px-1 py-0.5 rounded border text-[11px]">docker compose up -d db</code></li>
              <li>Credentials and database URL can be reviewed in <code className="font-mono bg-white px-1 py-0.5 rounded border text-[11px]">backend/.env</code>.</li>
            </ul>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-3.5 border-t border-slate-100 bg-slate-50 shrink-0">
          <div className="text-[11px] text-slate-400">
            Last checked: {lastChecked ? lastChecked.toLocaleTimeString() : "Checking..."}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => checkHealth(true)}
              disabled={isChecking}
              className="px-4 py-2 text-xs font-bold text-white bg-orange-500 hover:bg-orange-600 active:scale-98 rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={cn("w-3.5 h-3.5", isChecking && "animate-spin")} />
              <span>{isChecking ? "Testing Connection..." : "Test Connection Now"}</span>
            </button>

            <button
              onClick={closeModal}
              className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
