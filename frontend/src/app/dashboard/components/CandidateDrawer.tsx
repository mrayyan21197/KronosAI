"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { api, type Candidate } from "@/lib/api";
import { PIPELINE_COLUMNS, type PipelineStatus } from "./pipeline-config";

type CandidateDrawerProps = {
  candidateId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onStatusUpdated: () => void;
  onGenerateAssessment: (candidateId: string) => Promise<void>;
  onScheduleInvite: (candidateId: string) => Promise<void>;
};

export function CandidateDrawer({
  candidateId,
  open,
  onOpenChange,
  onStatusUpdated,
  onGenerateAssessment,
  onScheduleInvite,
}: CandidateDrawerProps) {
  const [candidate, setCandidate] = useState<Candidate | null>(null);
  const [loading, setLoading] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  useEffect(() => {
    if (!open || candidateId === null) {
      setCandidate(null);
      return;
    }

    let cancelled = false;

    async function loadDetail() {
      setLoading(true);

      try {
        const { data } = await api.get<{ candidate: Candidate }>(
          `/api/candidates/${candidateId}`,
        );

        if (!cancelled) {
          setCandidate(data.candidate);
        }
      } catch {
        if (!cancelled) {
          toast.error("Failed to load candidate profile");
          onOpenChange(false);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadDetail();

    return () => {
      cancelled = true;
    };
  }, [open, candidateId, onOpenChange]);

  async function handleStatusChange(status: PipelineStatus) {
    if (candidate === null || candidate.status === status) {
      return;
    }

    setUpdatingStatus(true);

    try {
      await api.patch(`/api/candidates/${candidate._id}/status`, { status });
      toast.success(`Moved to ${status.replace(/_/g, " ")}`);
      onOpenChange(false);
      onStatusUpdated();
    } catch {
      toast.error("Failed to update pipeline stage");
    } finally {
      setUpdatingStatus(false);
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="max-w-2xl overflow-y-auto rounded-l-[32px] border-l border-[#e5e5e0] bg-white p-8 text-[#0a0a0a] shadow-floating sm:max-w-2xl"
      >
        {loading || candidate === null ? (
          <div className="space-y-6 pt-4">
            <Skeleton className="h-8 w-48 bg-[#e5e5e0]" />
            <Skeleton className="h-4 w-64 bg-[#e5e5e0]" />
            <Skeleton className="h-32 w-full bg-[#e5e5e0]" />
            <Skeleton className="h-48 w-full bg-[#e5e5e0]" />
          </div>
        ) : (
          <>
            <SheetHeader className="border-b border-[#e5e5e0] pb-6">
              <SheetTitle className="font-heading text-2xl font-bold text-[#0a0a0a]">
                {candidate.name}
              </SheetTitle>
              <SheetDescription className="font-body text-sm text-[#737373]">
                {candidate.email}
              </SheetDescription>
            </SheetHeader>

            <div className="mt-6 space-y-8">
              <section>
                <p className="font-body mb-3 text-xs font-semibold tracking-[0.15em] text-[#737373] uppercase">
                  Pipeline Stage
                </p>
                <Select
                  value={candidate.status}
                  onValueChange={(value) =>
                    void handleStatusChange(value as PipelineStatus)
                  }
                  disabled={updatingStatus}
                >
                  <SelectTrigger className="font-body h-12 rounded-xl border-[#e5e5e0] bg-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PIPELINE_COLUMNS.map((column) => (
                      <SelectItem key={column.key} value={column.key}>
                        {column.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {updatingStatus && (
                  <p className="font-body mt-2 flex items-center gap-2 text-xs text-[#737373]">
                    <Loader2 size={14} className="animate-spin" />
                    Updating pipeline…
                  </p>
                )}
              </section>

              {(candidate.aiSummary || candidate.matchScore !== undefined) && (
                <section>
                  <p className="font-body mb-3 text-xs font-semibold tracking-[0.15em] text-[#737373] uppercase">
                    AI Context
                  </p>
                  <div className="font-body space-y-4 rounded-[32px] border border-[#e5e5e0] bg-[#fafaf8] p-5 text-base leading-relaxed text-[#333333]">
                    {candidate.matchScore !== undefined && (
                      <p className="font-heading text-2xl font-extrabold tracking-tighter text-[#0a0a0a]">
                        {Math.round(candidate.matchScore)}
                        <span className="font-body text-sm font-semibold text-[#737373]">
                          {" "}
                          / 100 fit score
                        </span>
                      </p>
                    )}
                    {candidate.aiSummary && (
                      <div className="whitespace-pre-wrap text-sm leading-relaxed text-[#333333]">
                        {candidate.aiSummary}
                      </div>
                    )}
                  </div>
                </section>
              )}

              {candidate.rawResumeText && (
                <section>
                  <p className="font-body mb-3 text-xs font-semibold tracking-[0.15em] text-[#737373] uppercase">
                    Raw Diagnostics
                  </p>
                  <pre className="font-body max-h-56 overflow-y-auto rounded-xl border border-[#e5e5e0] bg-[#fafaf8] p-4 text-xs leading-relaxed whitespace-pre-wrap text-[#333333]">
                    {candidate.rawResumeText}
                  </pre>
                </section>
              )}

              {candidate.assessment?.completedAt && (
                <section className="space-y-4">
                  <p className="font-body text-xs font-semibold tracking-[0.15em] text-[#737373] uppercase">
                    Assessment Summary
                  </p>

                  <div className="glass shadow-floating rounded-[32px] p-5">
                    <p className="font-heading text-3xl font-extrabold tracking-tighter text-[#0a0a0a]">
                      {candidate.assessment.aiScore ?? "—"}
                      <span className="font-body text-sm font-semibold text-[#737373]">
                        {" "}
                        / 100
                      </span>
                    </p>
                    {candidate.assessment.aiFeedback && (
                      <p className="font-body mt-3 text-sm leading-relaxed text-[#333333]">
                        {candidate.assessment.aiFeedback}
                      </p>
                    )}
                    {candidate.assessment.securityFlags &&
                      candidate.assessment.securityFlags.length > 0 && (
                        <div className="mt-4 flex flex-wrap gap-2">
                          {candidate.assessment.securityFlags.map((flag) => (
                            <span
                              key={flag}
                              className="font-body rounded-full border border-[#e5e5e0] bg-white px-3 py-1 text-[10px] font-semibold tracking-wide text-[#737373] uppercase"
                            >
                              {flag}
                            </span>
                          ))}
                        </div>
                      )}
                  </div>

                  {candidate.assessment.questions &&
                    candidate.assessment.questions.length > 0 && (
                      <div className="space-y-4">
                        {candidate.assessment.questions.map((question) => {
                          const answer = candidate.assessment?.answers?.find(
                            (item) => item.questionId === question.id,
                          );

                          return (
                            <div
                              key={question.id}
                              className="rounded-xl border border-[#e5e5e0] bg-white p-4"
                            >
                              <p className="font-body text-xs font-semibold tracking-wide text-[#737373] uppercase">
                                {question.type} question
                              </p>
                              <p className="font-heading mt-2 text-sm font-bold text-[#0a0a0a]">
                                {question.text}
                              </p>
                              <p className="font-body mt-3 text-sm leading-relaxed text-[#333333]">
                                {answer?.text?.trim().length
                                  ? answer.text
                                  : "No response recorded"}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    )}
                </section>
              )}

              {candidate.status === "interview_scheduled" &&
                candidate.interviewerMeetingLink && (
                  <section className="rounded-[32px] border border-[#e5e5e0] bg-[#fafaf8] p-5">
                    <p className="font-body mb-2 text-xs font-semibold tracking-[0.15em] text-[#737373] uppercase">
                      Interview
                    </p>
                    {candidate.interviewTime && (
                      <p className="font-body mb-4 text-sm text-[#333333]">
                        Scheduled for{" "}
                        {new Date(candidate.interviewTime).toLocaleString()}
                      </p>
                    )}
                    <a
                      href={candidate.interviewerMeetingLink}
                      target="_blank"
                      rel="noreferrer"
                      className="font-body inline-flex rounded-full bg-[#0a0a0a] px-5 py-2.5 text-xs font-semibold tracking-wider text-[#fafaf8] uppercase transition-opacity hover:opacity-90"
                    >
                      Join as Interviewer
                    </a>
                    <p className="font-body mt-3 text-xs leading-relaxed text-[#737373]">
                      Join with this host link before the candidate. You will be
                      the moderator and can admit them from the waiting room.
                    </p>
                  </section>
                )}

              <section className="flex flex-wrap gap-3 border-t border-[#e5e5e0] pt-6">
                {candidate.status === "shortlisted" && (
                  <button
                    type="button"
                    onClick={() => void onGenerateAssessment(candidate._id)}
                    className="font-body rounded-full bg-[#0a0a0a] px-5 py-2.5 text-xs font-semibold tracking-wider text-[#fafaf8] uppercase transition-opacity hover:opacity-90"
                  >
                    Send Assessment
                  </button>
                )}
                {candidate.status === "test_completed" && (
                  <button
                    type="button"
                    onClick={() => void onScheduleInvite(candidate._id)}
                    className="font-body rounded-full bg-[#0a0a0a] px-5 py-2.5 text-xs font-semibold tracking-wider text-[#fafaf8] uppercase transition-opacity hover:opacity-90"
                  >
                    Send Interview Invite
                  </button>
                )}
              </section>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
