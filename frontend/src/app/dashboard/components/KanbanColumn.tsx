"use client";

import { AnimatePresence } from "framer-motion";
import { Inbox } from "lucide-react";
import type { Candidate } from "@/lib/api";
import { CandidateCard } from "./CandidateCard";
import type { PipelineStatus } from "./pipeline-config";

type KanbanColumnProps = {
  status: PipelineStatus;
  label: string;
  candidates: Candidate[];
  jobTitleById: Map<string, string>;
  scoringThreshold: number;
  onSelectCandidate: (candidate: Candidate) => void;
};

export function KanbanColumn({
  label,
  candidates,
  jobTitleById,
  scoringThreshold,
  onSelectCandidate,
}: KanbanColumnProps) {
  return (
    <div className="flex h-full min-w-0 flex-1 flex-col rounded-[32px] border border-[#e5e5e0] bg-[#f5f5f0] p-4">
      <div className="mb-4 flex shrink-0 items-center justify-between gap-2">
        <h2 className="font-body text-[10px] font-bold tracking-[0.15em] text-[#737373] uppercase">
          {label}
        </h2>
        <span className="font-body flex size-6 items-center justify-center rounded-full border border-[#e5e5e0] bg-white text-[10px] font-bold text-[#0a0a0a]">
          {candidates.length}
        </span>
      </div>

      <div className="scrollbar-none flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto">
        <AnimatePresence mode="popLayout">
          {candidates.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-[#e5e5e0] bg-white/40 px-3 py-8 text-center">
              <Inbox
                size={18}
                strokeWidth={1.5}
                className="mb-2 text-[#737373]"
              />
              <p className="font-body text-[11px] font-semibold tracking-[0.15em] text-[#737373] uppercase">
                No candidates in stage
              </p>
            </div>
          ) : (
            candidates.map((candidate) => (
              <CandidateCard
                key={candidate._id}
                candidate={candidate}
                jobTitle={
                  candidate.jobId !== undefined
                    ? (jobTitleById.get(candidate.jobId) ?? "Open Position")
                    : "Open Position"
                }
                scoringThreshold={scoringThreshold}
                onSelect={onSelectCandidate}
              />
            ))
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
