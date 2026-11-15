/**
 * @fileoverview Barcode Preview & Print Modal for Product Catalog
 * @module components/products/BarcodeViewModal
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI Standards v1.2.0 (STANDARDS.md)
 * - Renders crisp SVG barcode representation (Code-128 / EAN-13 pattern)
 * - Supports print preview layout for standard thermal adhesive retail labels (50x25mm)
 *
 * @author Senior Development Team
 */

"use client";

import React, { useRef } from "react";
import {
  X,
  Printer,
  Copy,
  Check,
  Barcode as BarcodeIcon,
  Download,
  Tag,
} from "lucide-react";
import { Product } from "@/types/product-management";
import { formatCurrency } from "@/lib/utils";

export interface BarcodeViewModalProps {
  /** Target product whose barcode is being inspected */
  product: Product | null;
  /** Whether the dialog is visible */
  isOpen: boolean;
  /** Callback to close dialog */
  onClose: () => void;
}

/**
 * Procedural SVG Barcode Generator (Code-128 / EAN simulation)
 * Generates alternating vertical black and white stripes based on product barcode string
 */
function SvgBarcodePattern({ code }: { code: string }) {
  // Deterministic stripe widths based on character hash
  const generateBars = (input: string) => {
    const bars: { width: number; isBlack: boolean }[] = [];
    let isBlack = true;

    // Start guard bars
    bars.push({ width: 2, isBlack: true });
    bars.push({ width: 1, isBlack: false });
    bars.push({ width: 2, isBlack: true });

    for (let i = 0; i < input.length; i++) {
      const charCode = input.charCodeAt(i);
      const w1 = ((charCode % 3) + 1);
      const w2 = (((charCode >> 1) % 2) + 1);
      const w3 = (((charCode >> 2) % 3) + 1);

      bars.push({ width: w1, isBlack: !isBlack });
      bars.push({ width: w2, isBlack: isBlack });
      bars.push({ width: w3, isBlack: !isBlack });
    }

    // Stop guard bars
    bars.push({ width: 2, isBlack: true });
    bars.push({ width: 1, isBlack: false });
    bars.push({ width: 2, isBlack: true });

    return bars;
  };

  const bars = generateBars(code || "8901234567890");
  let currentX = 10;
  const height = 65;

  return (
    <svg
      viewBox="0 0 260 85"
      className="w-full max-w-[280px] h-20 mx-auto select-none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect width="260" height="85" fill="#FFFFFF" />
      {bars.map((bar, idx) => {
        const x = currentX;
        currentX += bar.width * 2.2;
        if (!bar.isBlack) return null;
        return (
          <rect
            key={idx}
            x={x}
            y={5}
            width={bar.width * 2.2}
            height={height}
            fill="#0F172A"
          />
        );
      })}
      <text
        x="130"
        y="80"
        textAnchor="middle"
        fontFamily="monospace"
        fontSize="11"
        fontWeight="bold"
        fill="#334155"
        letterSpacing="3"
      >
        {code}
      </text>
    </svg>
  );
}

/**
 * Barcode Preview & Sticker Printer Modal
 */
export function BarcodeViewModal({
  product,
  isOpen,
  onClose,
}: BarcodeViewModalProps) {
  const [copied, setCopied] = React.useState(false);
  const printAreaRef = useRef<HTMLDivElement>(null);

  if (!isOpen || !product) return null;

  const handleCopyBarcode = () => {
    if (product.barcode) {
      navigator.clipboard.writeText(product.barcode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-orange-50 text-orange-600 rounded-xl border border-orange-200">
              <BarcodeIcon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Product Barcode Label
              </h3>
              <p className="text-xs text-slate-500">
                Standard POS Thermal Sticker Preview (50mm × 25mm)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Barcode Printable Label Card */}
        <div className="p-6 space-y-5">
          <div
            ref={printAreaRef}
            className="p-5 bg-white border-2 border-dashed border-slate-300 rounded-2xl shadow-xs text-center space-y-3"
          >
            {/* Store Brand Header */}
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 border-b border-slate-100 pb-2">
              <span className="uppercase tracking-wider text-orange-600 font-extrabold">
                Retaillet POS
              </span>
              <span>HSN: {product.hsnCode || "N/A"}</span>
            </div>

            {/* Product Title */}
            <div className="space-y-0.5">
              <h4 className="text-sm font-bold text-slate-900 line-clamp-2">
                {product.name}
              </h4>
              <p className="text-xs text-slate-500 font-mono">
                SKU: {product.sku}
              </p>
            </div>

            {/* Barcode SVG Rendering */}
            <div className="py-2 bg-white flex justify-center">
              <SvgBarcodePattern code={product.barcode} />
            </div>

            {/* Retail Price and Tax Info */}
            <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
              <div className="text-left">
                <span className="text-[10px] text-slate-400 uppercase font-semibold block">
                  MRP (Incl. {product.taxRate}% GST)
                </span>
                <span className="text-base font-extrabold text-slate-900">
                  {formatCurrency(product.sellingPrice, true)}
                </span>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-slate-400 uppercase font-semibold block">
                  Unit
                </span>
                <span className="text-xs font-bold text-slate-700 uppercase">
                  1 {product.unit.shortCode}
                </span>
              </div>
            </div>
          </div>

          {/* Quick Info Specs */}
          <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-3 rounded-xl border border-slate-100">
            <div>
              <span className="text-slate-400 block text-[11px]">Barcode String</span>
              <div className="flex items-center gap-1.5 font-mono font-bold text-slate-800 mt-0.5">
                <span>{product.barcode}</span>
                <button
                  onClick={handleCopyBarcode}
                  title="Copy barcode"
                  className="p-1 hover:bg-slate-200 rounded text-slate-500 transition-colors"
                >
                  {copied ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">Current Stock</span>
              <span className="font-semibold text-slate-800 mt-0.5 block">
                {product.currentStock} {product.unit.shortCode} on hand
              </span>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-50/80 border-t border-slate-100">
          <button
            onClick={handleCopyBarcode}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span>Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Barcode</span>
              </>
            )}
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
            >
              Close
            </button>
            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Sticker</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
