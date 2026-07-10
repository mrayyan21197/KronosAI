"use client";

import { motion } from "framer-motion";
import { Skeleton } from "@/components/ui/skeleton";
import type { AdminMetrics } from "@/types/admin";
import {
  editorialItem,
  editorialStagger,
} from "@/components/marketing/motion-config";

type PlatformStatsGridProps = {
  metrics: AdminMetrics | null;
  loading: boolean;
};

export function PlatformStatsGrid({ metrics, loading }: PlatformStatsGridProps) {
  const tenants = metrics?.provisionedTenants ?? 0;
  const resumes = metrics?.globalIngestedResumes ?? 0;
  const queues = metrics?.activeBullmqQueueRuntimes ?? 0;
  const ringProgress = Math.min(100, tenants * 12);

  return (
    <motion.section
      id="overview"
      variants={editorialStagger}
      initial="hidden"
      animate="show"
      className="grid gap-4 md:grid-cols-3"
    >
      <motion.div
        variants={editorialItem}
        className="shadow-floating shadow-floating-hover rounded-[32px] border border-[#e5e5e0] bg-white p-6 hover:-translate-y-1"
      >
        {loading || metrics === null ? (
          <>
            <Skeleton className="mb-4 h-3 w-40 rounded-full bg-[#e5e5e0]" />
            <Skeleton className="h-14 w-20 rounded-xl bg-[#e5e5e0]" />
          </>
        ) : (
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-body text-[10px] font-bold tracking-[0.2em] text-[#737373] uppercase">
                Provisioned Tenants
              </p>
              <p className="font-heading mt-4 text-5xl leading-none font-extrabold tracking-tight text-[#0a0a0a]">
                {tenants}
              </p>
            </div>
            <div
              className="relative size-14 shrink-0 rounded-full border-4 border-[#e5e5e0] border-t-[#0a0a0a]"
              style={{ transform: `rotate(${ringProgress * 3.6}deg)` }}
              aria-hidden
            />
          </div>
        )}
      </motion.div>

      <motion.div
        variants={editorialItem}
        className="shadow-floating shadow-floating-hover rounded-[32px] border border-[#e5e5e0] bg-white p-6 hover:-translate-y-1"
      >
        {loading || metrics === null ? (
          <>
            <Skeleton className="mb-4 h-3 w-40 rounded-full bg-[#e5e5e0]" />
            <Skeleton className="h-14 w-20 rounded-xl bg-[#e5e5e0]" />
          </>
        ) : (
          <>
            <p className="font-body text-[10px] font-bold tracking-[0.2em] text-[#737373] uppercase">
              Global Ingested Resumes
            </p>
            <p className="font-heading mt-4 text-5xl leading-none font-extrabold tracking-tight text-[#0a0a0a]">
              {resumes}
            </p>
          </>
        )}
      </motion.div>

      <motion.div
        variants={editorialItem}
        className="shadow-floating shadow-floating-hover rounded-[32px] border border-[#e5e5e0] bg-white p-6 hover:-translate-y-1"
      >
        {loading || metrics === null ? (
          <>
            <Skeleton className="mb-4 h-3 w-40 rounded-full bg-[#e5e5e0]" />
            <Skeleton className="h-14 w-20 rounded-xl bg-[#e5e5e0]" />
          </>
        ) : (
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-body text-[10px] font-bold tracking-[0.2em] text-[#737373] uppercase">
                BullMQ Queue Status
              </p>
              <p className="font-heading mt-4 text-5xl leading-none font-extrabold tracking-tight text-[#0a0a0a]">
                {queues}
              </p>
            </div>
            <span className="animate-pulse-glow mt-2 inline-flex size-3 rounded-full bg-[#047857]" />
          </div>
        )}
      </motion.div>
    </motion.section>
  );
}
