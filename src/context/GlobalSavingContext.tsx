"use client";

import React, { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { subscribeToMutations } from "@/lib/firebase/firestore";

interface GlobalSavingContextType {
  isGlobalSaving: boolean;
  setManualSaving: (saving: boolean) => void;
}

const GlobalSavingContext = createContext<GlobalSavingContextType>({
  isGlobalSaving: false,
  setManualSaving: () => {},
});

export function GlobalSavingProvider({ children }: { children: ReactNode }) {
  const [isMutating, setIsMutating] = useState(false);
  const [manualSaving, setManualSaving] = useState(false);

  useEffect(() => {
    return subscribeToMutations((active) => {
      setIsMutating(active);
    });
  }, []);

  const isGlobalSaving = isMutating || manualSaving;

  return (
    <GlobalSavingContext.Provider
      value={{ isGlobalSaving, setManualSaving }}
    >
      {children}
      {isGlobalSaving && (
        <div
          aria-busy="true"
          aria-label="Saving changes, please wait"
          className="fixed inset-0 z-[9999] cursor-wait bg-slate-950/15 backdrop-blur-[1px] select-none"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
          onMouseDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
        />
      )}
    </GlobalSavingContext.Provider>
  );
}

export function useGlobalSaving() {
  return useContext(GlobalSavingContext);
}
