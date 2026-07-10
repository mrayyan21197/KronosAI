"use client";

import { motion } from "framer-motion";
import { Skeleton } from "@/components/ui/skeleton";
import type { DashboardStats } from "@/lib/api";
import {
  editorialItem,
  editorialStagger,
} from "@/components/marketing/motion-config";

type StatsGridProps = {
  stats: DashboardStats | null;
  loading: boolean;
};

const STAT_CARDS = [
  {
    key: "totalApplications",
    label: "Total Ingested Applications",
    format: (stats: DashboardStats) => stats.totalApplications,
    accent: "ring" as const,
  },
  {
    key: "activeJobPositions",
    label: "Active Vector Openings",
    format: (stats: DashboardStats) => stats.activeJobPositions,
    accent: "none" as const,
  },
  {
    key: "averageMatchScore",
    label: "Average Pipeline Fit Score",
    format: (stats: DashboardStats) =>
      Math.round(stats.averageMatchScore * 10) / 10,
    accent: "none" as const,
  },
  {
    key: "completedAssessments",
    label: "Evaluated Assessments",
    format: (stats: DashboardStats) => stats.completedAssessments,
    accent: "pulse" as const,
  },
] as const;

export function StatsGrid({ stats, loading }: StatsGridProps) {
  return (
    <motion.section
      variants={editorialStagger}
      initial="hidden"
      animate="show"
      className="grid shrink-0 gap-4 px-6 py-6 md:grid-cols-2 md:px-8 xl:grid-cols-4"
    >
      {STAT_CARDS.map((card) => {
        const value =
          !loading && stats !== null ? Number(card.format(stats)) : 0;
        const ringProgress = Math.min(100, value);

        return (
          <motion.div
            key={card.key}
            variants={editorialItem}
            className="shadow-floating shadow-floating-hover rounded-[32px] border border-[#e5e5e0] bg-white p-6 hover:-translate-y-1"
          >
            {loading || stats === null ? (
              <>
                <Skeleton className="mb-4 h-3 w-32 rounded-full bg-[#e5e5e0]" />
                <Skeleton className="h-12 w-24 rounded-xl bg-[#e5e5e0]" />
              </>
            ) : (
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-body text-[10px] font-bold tracking-[0.2em] text-[#737373] uppercase">
                    {card.label}
                  </p>
                  <p className="font-heading mt-4 text-4xl leading-none font-extrabold tracking-tight text-[#0a0a0a] md:text-5xl">
                    {card.format(stats)}
                  </p>
                </div>
                {card.accent === "ring" && (
                  <div
                    className="relative size-12 shrink-0 rounded-full border-4 border-[#e5e5e0] border-t-[#0a0a0a]"
                    style={{ transform: `rotate(${ringProgress * 3.6}deg)` }}
                    aria-hidden
                  />
                )}
                {card.accent === "pulse" && (
                  <span className="animate-pulse-glow mt-2 inline-flex size-3 rounded-full bg-[#047857]" />
                )}
              </div>
            )}
          </motion.div>
        );
      })}
    </motion.section>
  );
}
