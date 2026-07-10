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
      whileHover={{ y: -4 }}
      onClick={() => onSelect(candidate)}
      className="shadow-floating shadow-floating-hover w-full rounded-xl border border-[#e5e5e0] bg-white p-4 text-left hover:-translate-y-1"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="font-heading truncate text-base leading-tight font-extrabold tracking-tight text-[#0a0a0a]">
            {candidate.name}
          </p>
          <p className="font-body mt-1 text-[11px] font-medium tracking-wide text-[#737373]">
            {dateLabel}
          </p>
        </div>

        {score !== undefined && (
          <div className="shrink-0 text-right">
            <p
              className={cn(
                "font-heading text-xl leading-none font-extrabold tracking-tight",
                aboveThreshold ? "text-[#0a0a0a]" : "text-[#737373]",
              )}
            >
              {Math.round(score)}
            </p>
            <p className="font-body mt-1 text-[10px] font-semibold tracking-[0.15em] text-[#737373] uppercase">
              Fit
            </p>
          </div>
        )}
      </div>

      <span className="font-body mt-3 inline-flex max-w-full truncate rounded-full border border-[#e5e5e0] bg-[#fafaf8] px-2.5 py-1 text-[10px] font-semibold tracking-wider text-[#737373] uppercase">
        {jobTitle}
      </span>
    </motion.button>
  );
}
