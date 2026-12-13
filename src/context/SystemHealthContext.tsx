/**
 * @fileoverview Global System & Infrastructure Health Context Provider
 * @module context/SystemHealthContext
 *
 * Requirements & Standards:
 * - Probes FastAPI backend and PostgreSQL database connectivity
 * - Provides live system status, manual retry trigger, and diagnostic modal controls
 * - Prevents client panic by explicitly clarifying server issues vs data deletion
 */

"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from "react";
import { retailletApi, SystemHealthStatus } from "@/lib/api";

interface SystemHealthContextType {
  health: SystemHealthStatus | null;
  isChecking: boolean;
  isBackendConnected: boolean;
  isDatabaseConnected: boolean;
  isBackendOffline: boolean;
  isDbDisconnected: boolean;
  isFullyConnected: boolean;
  backendUrl: string;
  lastChecked: Date | null;
  checkHealth: (manual?: boolean) => Promise<SystemHealthStatus>;
  isModalOpen: boolean;
  openModal: () => void;
  closeModal: () => void;
}

const SystemHealthContext = createContext<SystemHealthContextType | undefined>(
  undefined
);

const BACKEND_URL =
  process.env.NEXT_PUBLIC_BACKEND_URL || "http://127.0.0.1:8000";

export function SystemHealthProvider({ children }: { children: ReactNode }) {
  const [health, setHealth] = useState<SystemHealthStatus | null>(null);
  const [isChecking, setIsChecking] = useState<boolean>(true);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);

  const checkHealth = useCallback(async (manual = false): Promise<SystemHealthStatus> => {
    if (manual) setIsChecking(true);
    try {
      const res = await retailletApi.checkHealth();
      setHealth(res);
      return res;
    } catch {
      const offlineStatus: SystemHealthStatus = {
        isBackendConnected: false,
        isDatabaseConnected: false,
        checkedAt: new Date(),
      };
      setHealth(offlineStatus);
      return offlineStatus;
    } finally {
      setIsChecking(false);
    }
  }, []);

  // Continuous background probe every 8 seconds
  useEffect(() => {
    checkHealth();

    const interval = setInterval(() => {
      checkHealth();
    }, 8000);

    return () => clearInterval(interval);
  }, [checkHealth]);

  const isBackendConnected = Boolean(health?.isBackendConnected);
  const isDatabaseConnected = Boolean(health?.isDatabaseConnected);
  const isBackendOffline = !isChecking && !isBackendConnected;
  const isDbDisconnected = !isChecking && isBackendConnected && !isDatabaseConnected;
  const isFullyConnected = isBackendConnected && isDatabaseConnected;

  const value: SystemHealthContextType = {
    health,
    isChecking,
    isBackendConnected,
    isDatabaseConnected,
    isBackendOffline,
    isDbDisconnected,
    isFullyConnected,
    backendUrl: BACKEND_URL,
    lastChecked: health?.checkedAt || null,
    checkHealth,
    isModalOpen,
    openModal: () => setIsModalOpen(true),
    closeModal: () => setIsModalOpen(false),
  };

  return (
    <SystemHealthContext.Provider value={value}>
      {children}
    </SystemHealthContext.Provider>
  );
}

export function useSystemHealth(): SystemHealthContextType {
  const context = useContext(SystemHealthContext);
  if (!context) {
    const now = new Date();
    return {
      health: {
        isBackendConnected: true,
        isDatabaseConnected: true,
        service: "Firebase",
        checkedAt: now,
      },
      isChecking: false,
      isBackendConnected: true,
      isDatabaseConnected: true,
      isBackendOffline: false,
      isDbDisconnected: false,
      isFullyConnected: true,
      backendUrl: "firebase",
      lastChecked: now,
      checkHealth: async () => ({
        isBackendConnected: true,
        isDatabaseConnected: true,
        service: "Firebase",
        checkedAt: new Date(),
      }),
      isModalOpen: false,
      openModal: () => {},
      closeModal: () => {},
    };
  }
  return context;
}
