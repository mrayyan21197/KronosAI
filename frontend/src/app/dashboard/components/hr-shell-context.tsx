"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

type HrShellContextValue = {
  searchQuery: string;
  setSearchQuery: (value: string) => void;
  refreshToken: number;
  triggerRefresh: () => void;
};

const HrShellContext = createContext<HrShellContextValue | null>(null);

export function HrShellProvider({ children }: { children: ReactNode }) {
  const [searchQuery, setSearchQuery] = useState("");
  const [refreshToken, setRefreshToken] = useState(0);

  const triggerRefresh = useCallback(() => {
    setRefreshToken((token) => token + 1);
  }, []);

  const value = useMemo(
    () => ({
      searchQuery,
      setSearchQuery,
      refreshToken,
      triggerRefresh,
    }),
    [searchQuery, refreshToken, triggerRefresh],
  );

  return (
    <HrShellContext.Provider value={value}>{children}</HrShellContext.Provider>
  );
}

export function useHrShell() {
  const context = useContext(HrShellContext);

  if (context === null) {
    throw new Error("useHrShell must be used within HrShellProvider");
  }

  return context;
}
