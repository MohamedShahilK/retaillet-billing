"use client";

import React, { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import {
  DEFAULT_THEME_SETTINGS,
  getUserDoc,
  saveUserTheme,
  type ThemeSettings,
} from "@/lib/services/userService";
import {
  Palette,
  Sun,
  Moon,
  Monitor,
  Check,
  RotateCcw,
  Save,
  Sparkles,
  Loader2,
} from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Sidebar } from "@/components/layout/Sidebar";
import { QuickPosModal } from "@/components/pos/QuickPosModal";
import { CommandPaletteModal } from "@/components/dashboard/CommandPaletteModal";

const ACCENT_PRESETS = [
  { name: "Retaillet Orange", hex: "#f97316" },
  { name: "Indigo", hex: "#4f46e5" },
  { name: "Emerald", hex: "#10b981" },
  { name: "Rose", hex: "#f43f5e" },
  { name: "Blue", hex: "#2563eb" },
  { name: "Violet", hex: "#7c3aed" },
];

export default function ThemeSettingsPage() {
  const { user } = useAuth();
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isOpenMobile, setIsOpenMobile] = useState(false);
  const [isPosOpen, setIsPosOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);

  const [theme, setTheme] = useState<ThemeSettings>(DEFAULT_THEME_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!user?.uid) {
      setLoading(false);
      return;
    }
    getUserDoc(user.uid)
      .then((doc) => {
        if (doc?.themeSettings) {
          setTheme({ ...DEFAULT_THEME_SETTINGS, ...doc.themeSettings });
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user?.uid]);

  useEffect(() => {
    document.documentElement.style.setProperty("--primary", theme.accentColor);
    const prefersDark =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches;
    const isDark =
      theme.mode === "dark" || (theme.mode === "system" && prefersDark);
    document.documentElement.classList.toggle("dark", isDark);
  }, [theme.accentColor, theme.mode]);

  const handleSave = async () => {
    if (!user?.uid) return;
    setSaving(true);
    setSavedMsg(null);
    setErrorMsg(null);
    try {
      await saveUserTheme(user.uid, theme);
      setSavedMsg("Theme settings saved to your user profile.");
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to save theme settings"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setTheme(DEFAULT_THEME_SETTINGS);
    setSavedMsg(null);
  };

  if (loading) {
    return (
      <div className="p-8 text-sm text-slate-500">Loading theme settings...</div>
    );
  }

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar
        isCollapsed={isSidebarCollapsed}
        isOpenMobile={isOpenMobile}
        onCloseMobile={() => setIsOpenMobile(false)}
        currentPath="/settings/theme"
      />

      <div className="flex-1 flex flex-col min-w-0">
        <Header
          onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
          isCollapsed={isSidebarCollapsed}
          onOpenMobile={() => setIsOpenMobile(true)}
          onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
          onOpenPos={() => setIsPosOpen(true)}
        />

        <main className="flex-1 p-6 md:p-8 max-w-4xl w-full mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
            <Palette className="w-6 h-6 text-orange-500" />
            <span>Theme Settings</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Customize appearance and save preferences to your Firestore user document.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleReset}
            className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            style={{ backgroundColor: theme.accentColor }}
            className="px-4 py-2 text-xs font-semibold text-white rounded-xl shadow-sm hover:opacity-90 disabled:opacity-60 flex items-center gap-1.5"
          >
            {saving ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            <span>{saving ? "Saving..." : "Save Preferences"}</span>
          </button>
        </div>
      </div>

      {savedMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">
          {savedMsg}
        </div>
      )}
      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
          {errorMsg}
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-6">
        {/* Color Mode */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
          <h2 className="text-sm font-semibold text-slate-800">Color Mode</h2>
          <div className="grid grid-cols-3 gap-2.5">
            {(
              [
                { id: "light", label: "Light", Icon: Sun },
                { id: "dark", label: "Dark", Icon: Moon },
                { id: "system", label: "System", Icon: Monitor },
              ] as const
            ).map(({ id, label, Icon }) => {
              const active = theme.mode === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTheme({ ...theme, mode: id })}
                  className={`flex flex-col items-center gap-2 p-3 rounded-xl border text-xs font-medium transition-all ${
                    active
                      ? "border-orange-500 bg-orange-50/60 text-orange-700"
                      : "border-slate-200 hover:bg-slate-50 text-slate-600"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Accent Color */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
          <h2 className="text-sm font-semibold text-slate-800">Accent Color</h2>
          <div className="flex flex-wrap items-center gap-2.5">
            {ACCENT_PRESETS.map((preset) => {
              const active =
                theme.accentColor.toLowerCase() === preset.hex.toLowerCase();
              return (
                <button
                  key={preset.hex}
                  type="button"
                  title={preset.name}
                  onClick={() => setTheme({ ...theme, accentColor: preset.hex })}
                  style={{ backgroundColor: preset.hex }}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-white shadow-xs ring-2 ring-offset-2 ring-transparent hover:scale-105 transition-transform"
                >
                  {active && <Check className="w-4 h-4" />}
                </button>
              );
            })}
            <input
              type="color"
              value={theme.accentColor}
              onChange={(e) =>
                setTheme({ ...theme, accentColor: e.target.value })
              }
              title="Custom Accent Color"
              className="w-8 h-8 rounded-full border border-slate-200 cursor-pointer"
            />
          </div>
        </div>

        {/* UI Density */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
          <h2 className="text-sm font-semibold text-slate-800">UI Density</h2>
          <div className="grid grid-cols-3 gap-2.5">
            {(["compact", "default", "comfortable"] as const).map((scale) => (
              <button
                key={scale}
                type="button"
                onClick={() => setTheme({ ...theme, fontScale: scale })}
                className={`py-2.5 px-3 rounded-xl border text-xs font-medium capitalize transition-all ${
                  theme.fontScale === scale
                    ? "border-orange-500 bg-orange-50/60 text-orange-700"
                    : "border-slate-200 hover:bg-slate-50 text-slate-600"
                }`}
              >
                {scale}
              </button>
            ))}
          </div>
        </div>

        {/* Corner Radius */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
          <h2 className="text-sm font-semibold text-slate-800">Corner Radius</h2>
          <div className="grid grid-cols-3 gap-2.5">
            {(["sharp", "rounded", "pill"] as const).map((radius) => (
              <button
                key={radius}
                type="button"
                onClick={() => setTheme({ ...theme, borderRadius: radius })}
                className={`py-2.5 px-3 rounded-xl border text-xs font-medium capitalize transition-all ${
                  theme.borderRadius === radius
                    ? "border-orange-500 bg-orange-50/60 text-orange-700"
                    : "border-slate-200 hover:bg-slate-50 text-slate-600"
                }`}
              >
                {radius}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Live Preview */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
          <Sparkles className="w-4 h-4 text-orange-500" />
          <span>Live Preview</span>
        </div>
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-slate-800">
              Sample Invoice #INV-2026-00001
            </p>
            <p className="text-xs text-slate-500">
              Mode: {theme.mode} • Density: {theme.fontScale} • Radius:{" "}
              {theme.borderRadius}
            </p>
          </div>
          <button
            type="button"
            style={{ backgroundColor: theme.accentColor }}
            className="px-4 py-2 text-xs font-semibold text-white rounded-xl shadow-xs"
          >
            Primary Action
          </button>
        </div>
      </div>
        </main>
      </div>

      <QuickPosModal isOpen={isPosOpen} onClose={() => setIsPosOpen(false)} />
      <CommandPaletteModal
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
      />
    </div>
  );
}
