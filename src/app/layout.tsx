/**
 * @fileoverview Root Application Layout for Retaillet Enterprise
 * @module app/layout
 */

import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { GlobalSavingProvider } from "@/context/GlobalSavingContext";

export const metadata: Metadata = {
  title: "Retaillet | Enterprise Business Billing, POS & Inventory Management",
  description:
    "Cloud-native point-of-sale, multi-store billing, inventory auditing, and financial analytics platform powered by Firebase.",
  keywords: ["billing", "POS", "inventory management", "retail", "invoicing", "nextjs", "firebase"],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="antialiased h-full">
      <body className="min-h-full bg-slate-50 text-slate-800 font-sans selection:bg-orange-500 selection:text-white flex flex-col">
        <AuthProvider>
          <GlobalSavingProvider>
            <AuthGuard>
              <div className="flex-1 flex flex-col min-h-0">
                {children}
              </div>
            </AuthGuard>
          </GlobalSavingProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
