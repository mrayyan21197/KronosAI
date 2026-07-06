"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import type { AdminLogEntry } from "@/types/admin";

type SystemLogProps = {
  refreshKey: number;
};

export function SystemLog({ refreshKey }: SystemLogProps) {
  const [logs, setLogs] = useState<AdminLogEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const loadLogs = useCallback(async () => {
    setLoading(true);

    try {
      const { data } = await api.get<{ logs: AdminLogEntry[] }>(
        "/api/admin/logs",
      );
      setLogs(data.logs);
    } catch {
      toast.error("Failed to load audit trail");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs, refreshKey]);

  return (
    <section className="shadow-floating rounded-[32px] border border-[#e5e5e0] bg-white p-8">
      <p className="font-body text-xs font-bold tracking-[0.25em] text-neutral-500 uppercase">
        Infrastructure Audit Trail
      </p>
      <h2 className="font-heading mt-2 text-2xl font-extrabold tracking-tight text-[#0a0a0a] uppercase">
        System Activity Console
      </h2>

      <div className="scrollbar-none mt-6 max-h-64 overflow-y-auto rounded-xl border border-[#e5e5e0] bg-[#fafaf8] p-4">
        {loading ? (
          <div className="space-y-2">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-4 w-full bg-[#e5e5e0]" />
            ))}
          </div>
        ) : logs.length === 0 ? (
          <p className="font-body text-sm text-[#737373]">
            No platform events recorded yet.
          </p>
        ) : (
          <ul className="space-y-2">
            {logs.map((entry) => (
              <li
                key={entry._id}
                className="font-body text-[0.85rem] leading-relaxed font-medium text-[#0a0a0a]"
              >
                <span className="text-[#737373]">[{entry.timestamp}]</span>{" "}
                {entry.message}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
