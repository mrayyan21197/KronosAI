"use client";

import { motion } from "framer-motion";
import { Skeleton } from "@/components/ui/skeleton";
import type { DashboardStats } from "@/lib/api";
import { springEntrance } from "@/components/marketing/motion-config";

type StatsGridProps = {
  stats: DashboardStats | null;
  loading: boolean;
};

const STAT_CARDS = [
  {
    key: "totalApplications",
    label: "Total Ingested Applications",
    format: (stats: DashboardStats) => stats.totalApplications,
  },
  {
    key: "activeJobPositions",
    label: "Active Vector Openings",
    format: (stats: DashboardStats) => stats.activeJobPositions,
  },
  {
    key: "averageMatchScore",
    label: "Average Pipeline Fit Score",
    format: (stats: DashboardStats) =>
      Math.round(stats.averageMatchScore * 10) / 10,
  },
  {
    key: "completedAssessments",
    label: "Evaluated Assessments",
    format: (stats: DashboardStats) => stats.completedAssessments,
  },
] as const;

export function StatsGrid({ stats, loading }: StatsGridProps) {
  return (
    <section className="grid shrink-0 gap-4 px-6 py-6 md:grid-cols-2 md:px-8 xl:grid-cols-4">
      {STAT_CARDS.map((card, index) => (
        <motion.div
          key={card.key}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...springEntrance, delay: index * 0.05 }}
          className="glass shadow-floating rounded-[32px] p-6"
        >
          {loading || stats === null ? (
            <>
              <Skeleton className="mb-4 h-3 w-32 bg-[#e5e5e0]" />
              <Skeleton className="h-12 w-20 bg-[#e5e5e0]" />
            </>
          ) : (
            <>
              <p className="font-body text-xs font-semibold tracking-[0.15em] text-[#737373] uppercase">
                {card.label}
              </p>
              <p className="font-heading mt-3 text-5xl leading-none font-extrabold tracking-tighter text-[#0a0a0a] md:text-[3rem]">
                {card.format(stats)}
              </p>
            </>
          )}
        </motion.div>
      ))}
    </section>
  );
}
