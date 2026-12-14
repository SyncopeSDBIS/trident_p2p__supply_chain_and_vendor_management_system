import { useContext } from "react";
import { TabContext, TabContextValue } from "@/context/TabContext";

export function useTabManager(): TabContextValue {
  const ctx = useContext(TabContext);
  if (!ctx) {
    throw new Error("useTabManager must be used within a TabProvider");
  }
  return ctx;
}
