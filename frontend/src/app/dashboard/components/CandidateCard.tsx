"use client";

import { format } from "date-fns";
import { motion } from "framer-motion";
import type { Candidate } from "@/lib/api";
import { cn } from "@/lib/utils";
import { springEntrance } from "@/components/marketing/motion-config";

type CandidateCardProps = {
  candidate: Candidate;
  jobTitle: string;
  scoringThreshold: number;
  onSelect: (candidate: Candidate) => void;
};

export function CandidateCard({
  candidate,
  jobTitle,
  scoringThreshold,
  onSelect,
}: CandidateCardProps) {
  const dateSource = candidate.updatedAt ?? candidate.createdAt;
  const dateLabel =
    dateSource !== undefined
      ? format(new Date(dateSource), "MMM d, yyyy")
      : "—";

  const score = candidate.matchScore;
  const aboveThreshold =
    score !== undefined && score >= scoringThreshold;

  return (
    <motion.button
      type="button"
      layoutId={`candidate-${candidate._id}`}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={springEntrance}
      whileHover={{ y: -4, scale: 1.01 }}
      onClick={() => onSelect(candidate)}
      className="shadow-floating w-full rounded-xl border border-[#e5e5e0] bg-white p-4 text-left transition-shadow hover:shadow-[0_12px_40px_-8px_rgba(0,0,0,0.1)]"
    >
      <p className="font-heading text-base leading-tight font-bold text-[#0a0a0a]">
        {candidate.name}
      </p>
      <p className="font-body mt-1 text-[11px] tracking-wide text-[#737373]">
        {dateLabel}
      </p>
      <span className="font-body mt-3 inline-block rounded-full border border-[#e5e5e0] bg-[#fafaf8] px-2.5 py-1 text-[10px] font-semibold tracking-wide text-[#737373] uppercase">
        {jobTitle}
      </span>
      {score !== undefined && (
        <p className="font-heading mt-3 text-lg font-extrabold tracking-tight">
          <span
            className={cn(
              aboveThreshold ? "text-[#0a0a0a]" : "text-[#737373]",
            )}
          >
            {Math.round(score)}
          </span>
          <span className="font-body text-xs font-semibold text-[#737373]">
            {" "}
            / 100
          </span>
        </p>
      )}
    </motion.button>
  );
}
