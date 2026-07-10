"use client";

import { LayoutGroup } from "framer-motion";
import { useCallback, useEffect, useMemo, useState } from "react";
import { isAxiosError } from "axios";
import { toast } from "sonner";
import { api, type Candidate, type DashboardStats, type Job } from "@/lib/api";
import { useAuthStore } from "@/store/auth.store";
import { StatsGrid } from "./components/StatsGrid";
import { KanbanColumn } from "./components/KanbanColumn";
import { CandidateDrawer } from "./components/CandidateDrawer";
import { HrHeader } from "./components/HrHeader";
import { useHrShell } from "./components/hr-shell-context";
import { PIPELINE_COLUMNS, type PipelineStatus } from "./components/pipeline-config";

export default function DashboardPage() {
  const organization = useAuthStore((state) => state.organization);
  const user = useAuthStore((state) => state.user);
  const { searchQuery, refreshToken } = useHrShell();

  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedCandidateId, setSelectedCandidateId] = useState<string | null>(
    null,
  );
  const [drawerOpen, setDrawerOpen] = useState(false);

  const scoringThreshold = organization?.scoringThreshold ?? 70;

  const loadData = useCallback(async () => {
    setLoading(true);

    try {
      const [candidateRes, statsRes, jobsRes] = await Promise.all([
        api.get<{ candidates: Candidate[] }>("/api/candidates"),
        api.get<{ stats: DashboardStats }>("/api/candidates/dashboard"),
        api.get<{ jobs: Job[] }>("/api/jobs"),
      ]);

      setCandidates(candidateRes.data.candidates);
      setStats(statsRes.data.stats);
      setJobs(jobsRes.data.jobs);
    } catch {
      toast.error("Failed to load dashboard data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData, refreshToken]);

  const jobTitleById = useMemo(() => {
    const map = new Map<string, string>();
    for (const job of jobs) {
      map.set(job._id, job.title);
    }
    return map;
  }, [jobs]);

  const filteredCandidates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q.length === 0) {
      return candidates;
    }

    return candidates.filter((candidate) => {
      const jobTitle =
        candidate.jobId !== undefined
          ? (jobTitleById.get(candidate.jobId) ?? "")
          : "";

      return (
        candidate.name.toLowerCase().includes(q) ||
        candidate.email.toLowerCase().includes(q) ||
        jobTitle.toLowerCase().includes(q) ||
        candidate.status.toLowerCase().includes(q)
      );
    });
  }, [candidates, searchQuery, jobTitleById]);

  const grouped = useMemo(() => {
    const map = new Map<PipelineStatus, Candidate[]>();

    for (const column of PIPELINE_COLUMNS) {
      map.set(column.key, []);
    }

    for (const candidate of filteredCandidates) {
      const status = candidate.status as PipelineStatus;
      const list = map.get(status);

      if (list !== undefined) {
        list.push(candidate);
      }
    }

    return map;
  }, [filteredCandidates]);

  function handleSelectCandidate(candidate: Candidate) {
    setSelectedCandidateId(candidate._id);
    setDrawerOpen(true);
  }

  async function handleGenerateAssessment(candidateId: string) {
    try {
      await api.post(`/api/candidates/${candidateId}/generate-assessment`);
      toast.success("Assessment invite emailed to the candidate");
      setDrawerOpen(false);
      await loadData();
    } catch (error) {
      const message =
        isAxiosError(error) &&
        typeof error.response?.data === "object" &&
        error.response.data !== null &&
        "message" in error.response.data &&
        typeof error.response.data.message === "string"
          ? error.response.data.message
          : "Failed to send assessment invite";
      toast.error(message);
    }
  }

  async function handleScheduleInvite(candidateId: string) {
    try {
      await api.post(`/api/candidates/${candidateId}/schedule-invite`);
      toast.success("Interview invite sent");
      await loadData();
    } catch {
      toast.error("Failed to send schedule invite");
    }
  }

  return (
    <>
      <HrHeader />

      <main className="flex min-h-0 flex-1 flex-col">
        <div className="space-y-2 px-6 pt-6 md:px-8">
          <p className="font-body text-[10px] font-bold tracking-[0.25em] text-[#737373] uppercase">
            Executive Command Center
          </p>
          <h2 className="font-heading text-4xl font-extrabold tracking-tight text-[#0a0a0a] md:text-5xl">
            Recruitment Pipeline
          </h2>
          <p className="font-body text-sm text-[#333333]">
            {organization?.name}
            <span className="mx-2 text-[#e5e5e0]">·</span>
            <span className="text-[#737373]">
              {user?.name} ({user?.role})
            </span>
            {searchQuery.trim().length > 0 && (
              <>
                <span className="mx-2 text-[#e5e5e0]">·</span>
                <span className="text-[#1351AA]">
                  {filteredCandidates.length} match
                  {filteredCandidates.length === 1 ? "" : "es"}
                </span>
              </>
            )}
          </p>
        </div>

        <StatsGrid stats={stats} loading={loading} />

        <section className="min-h-0 flex-1 px-6 pb-8 md:px-8">
          <LayoutGroup>
            <div className="scrollbar-none flex h-[calc(100vh-320px)] min-h-[420px] gap-3 overflow-x-auto overflow-y-hidden pb-2">
              {PIPELINE_COLUMNS.map((column) => (
                <div
                  key={column.key}
                  className="h-full w-[220px] shrink-0 md:w-[240px] xl:min-w-0 xl:flex-1"
                >
                  <KanbanColumn
                    status={column.key}
                    label={column.label}
                    candidates={grouped.get(column.key) ?? []}
                    jobTitleById={jobTitleById}
                    scoringThreshold={scoringThreshold}
                    onSelectCandidate={handleSelectCandidate}
                  />
                </div>
              ))}
            </div>
          </LayoutGroup>
        </section>
      </main>

      <CandidateDrawer
        candidateId={selectedCandidateId}
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        onStatusUpdated={() => void loadData()}
        onGenerateAssessment={handleGenerateAssessment}
        onScheduleInvite={handleScheduleInvite}
      />
    </>
  );
}
