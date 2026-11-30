/**
 * @fileoverview Root Application Layout for Retaillet Enterprise
 * @module app/layout
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI Standards v1.0 (STANDARDS.md)
 * - Uses hermetic high-performance system typography without external font download dependencies
 * - Sets viewport metadata and clean background
 *
 * @author Senior Development Team
 */

import type { Metadata } from "next";
import "./globals.css";
import { SystemHealthProvider } from "@/context/SystemHealthContext";
import { ServerStatusBanner } from "@/components/common/ServerStatusBanner";
import { ServerStatusModal } from "@/components/common/ServerStatusModal";

export const metadata: Metadata = {
  title: "Retaillet | Enterprise Business Billing, POS & Inventory Management",
  description:
    "Cloud-native point-of-sale, multi-store billing, inventory auditing, and financial analytics platform.",
  keywords: ["billing", "POS", "inventory management", "retail", "invoicing", "nextjs"],
};

let lastTerminalLogTime = 0;

/**
 * Server-side health probe: logs real-time FastAPI and PostgreSQL connectivity
 * directly into the developer's terminal where `npm run dev` is running.
 */
async function probeAndLogConnectionStatus(): Promise<void> {
  const now = Date.now();
  // Throttle to log at most once every 6 seconds to keep terminal clean
  if (now - lastTerminalLogTime < 6000) return;
  lastTerminalLogTime = now;

  const backendUrl =
    process.env.NEXT_PUBLIC_BACKEND_URL || "http://127.0.0.1:8000";

  try {
    const res = await fetch(`${backendUrl}/health`, {
      signal: AbortSignal.timeout(1800),
      cache: "no-store",
    });

    if (res.ok || res.status === 207) {
      const data = await res.json();
      const isDbConnected = data.database === "connected";

      console.log("\n\x1b[36m================ [ RETAILLET SYSTEM STATUS ] ================\x1b[0m");
      console.log(
        "  FastAPI Backend:  \x1b[32m[ CONNECTED ]\x1b[0m  " + backendUrl
      );
      if (isDbConnected) {
        console.log(
          "  PostgreSQL DB:    \x1b[32m[ CONNECTED ]\x1b[0m  Port 5432 (retaillet_db)"
        );
      } else {
        console.log(
          "  PostgreSQL DB:    \x1b[33m[ DISCONNECTED ]\x1b[0m " +
            (data.database_error || "Check PostgreSQL service / credentials in backend/.env")
        );
      }
      console.log("\x1b[36m==============================================================\x1b[0m\n");
    }
  } catch {
    console.log("\n\x1b[33m================ [ RETAILLET SYSTEM STATUS ] ================\x1b[0m");
    console.log(
      "  FastAPI Backend:  \x1b[31m[ OFFLINE ]\x1b[0m      " + backendUrl
    );
    console.log(
      "  PostgreSQL DB:    \x1b[31m[ WAITING ]\x1b[0m      Backend required"
    );
    console.log(
      "  Start Backend:    \x1b[36mcd backend; .\\.venv\\Scripts\\Activate.ps1; uvicorn app.main:app --reload\x1b[0m"
    );
    console.log("\x1b[33m==============================================================\x1b[0m\n");
  }
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Execute terminal health probe on page request
  await probeAndLogConnectionStatus();

  return (
    <html lang="en" className="antialiased h-full">
      <body className="min-h-full bg-slate-50 text-slate-800 font-sans selection:bg-orange-500 selection:text-white flex flex-col">
        <SystemHealthProvider>
          <ServerStatusBanner />
          <div className="flex-1 flex flex-col min-h-0">
            {children}
          </div>
          <ServerStatusModal />
        </SystemHealthProvider>
      </body>
    </html>
  );
}
