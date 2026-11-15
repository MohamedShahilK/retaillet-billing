/**
 * @fileoverview Core styling and class name merging utilities
 * @module lib/utils
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI Standards v1.0 (STANDARDS.md)
 * - Safe class name resolution using clsx and tailwind-merge
 *
 * @author Senior Development Team
 */

import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Combines conditional class names and resolves Tailwind CSS class conflicts.
 *
 * @param inputs - Array of class names, conditionals, or objects
 * @returns Optimized class name string
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/**
 * Formats numeric values to USD currency string (e.g., $48,988,078).
 *
 * @param amount - The numeric dollar amount
 * @param includeDecimals - Whether to enforce 2 decimal places
 * @returns Formatted currency string
 */
export function formatCurrency(amount: number, includeDecimals: boolean = false): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: includeDecimals ? 2 : 0,
    maximumFractionDigits: includeDecimals ? 2 : 0,
  }).format(amount);
}

/**
 * Formats large numbers with compact abbreviation (e.g. 49K, 5.5K).
 *
 * @param value - The numeric value
 * @returns Formatted compact string
 */
export function formatCompact(value: number): string {
  return new Intl.NumberFormat("en-US", {
    notation: "compact",
    compactDisplay: "short",
  }).format(value);
}

/**
 * Formats ISO date string or Date object into human-readable date (e.g., 14 Nov 2024).
 *
 * @param date - Date instance or ISO string
 * @param includeTime - Whether to append HH:MM time
 * @returns Formatted date string
 */
export function formatDate(date: string | Date, includeTime: boolean = false): string {
  if (!date) return "—";
  try {
    const d = typeof date === "string" ? new Date(date) : date;
    if (isNaN(d.getTime())) return String(date);
    return new Intl.DateTimeFormat("en-US", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      ...(includeTime
        ? {
            hour: "2-digit",
            minute: "2-digit",
            hour12: true,
          }
        : {}),
    }).format(d);
  } catch {
    return String(date);
  }
}
