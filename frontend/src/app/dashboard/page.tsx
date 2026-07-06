"use client";

import Link from "next/link";
import { LayoutGroup } from "framer-motion";
import { useCallback, useEffect, useMemo, useState } from "react";
import { isAxiosError } from "axios";
import { toast } from "sonner";
import { api, type Candidate, type DashboardStats, type Job } from "@/lib/api";
import { useAuthStore } from "@/store/auth.store";
import { StatsGrid } from "./components/StatsGrid";
import { KanbanColumn } from "./components/KanbanColumn";
import { CandidateDrawer } from "./components/CandidateDrawer";
import { PIPELINE_COLUMNS, type PipelineStatus } from "./components/pipeline-config";

export default function DashboardPage() {
  const user = useAuthStore((state) => state.user);
  const organization = useAuthStore((state) => state.organization);
  const logout = useAuthStore((state) => state.logout);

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
  }, [loadData]);

  const jobTitleById = useMemo(() => {
    const map = new Map<string, string>();
    for (const job of jobs) {
      map.set(job._id, job.title);
    }
    return map;
  }, [jobs]);

  const grouped = useMemo(() => {
    const map = new Map<PipelineStatus, Candidate[]>();

    for (const column of PIPELINE_COLUMNS) {
      map.set(column.key, []);
    }

    for (const candidate of candidates) {
      const status = candidate.status as PipelineStatus;
      const list = map.get(status);

      if (list !== undefined) {
        list.push(candidate);
      }
    }

    return map;
  }, [candidates]);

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
    <div className="font-body flex h-screen flex-col overflow-hidden bg-[#fafaf8] text-[#0a0a0a]">
      <header className="shrink-0 border-b border-[#e5e5e0] bg-[#fafaf8]/90 px-6 py-5 backdrop-blur-md md:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-body text-xs font-semibold tracking-[0.15em] text-[#737373] uppercase">
              Executive Command Center
            </p>
            <h1 className="font-heading text-2xl font-bold tracking-tight text-[#0a0a0a] md:text-3xl">
              Recruitment Pipeline
            </h1>
            <p className="font-body mt-1 text-sm text-[#737373]">
              {organization?.name} · {user?.name} ({user?.role})
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            {user?.role === "super_admin" && (
              <Link
                href="/admin/dashboard"
                className="font-body rounded-full border border-[#1351AA] bg-[rgba(19,81,170,0.1)] px-5 py-2.5 text-xs font-semibold tracking-wider text-[#1351AA] uppercase transition-colors hover:bg-[rgba(19,81,170,0.15)]"
              >
                Platform Console
              </Link>
            )}
            <Link
              href="/dashboard/jobs"
              className="font-body rounded-full border border-[#e5e5e0] bg-white px-5 py-2.5 text-xs font-semibold tracking-wider text-[#0a0a0a] uppercase transition-colors hover:bg-[#f5f5f0]"
            >
              Job Management
            </Link>
            <button
              type="button"
              onClick={() => void logout()}
              className="font-body rounded-full bg-[#0a0a0a] px-5 py-2.5 text-xs font-semibold tracking-wider text-[#fafaf8] uppercase transition-opacity hover:opacity-90"
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <StatsGrid stats={stats} loading={loading} />

      <section className="min-h-0 flex-1 px-6 pb-6 md:px-8">
        <LayoutGroup>
          <div className="flex h-[calc(100vh-280px)] gap-3 overflow-hidden">
            {PIPELINE_COLUMNS.map((column) => (
              <KanbanColumn
                key={column.key}
                status={column.key}
                label={column.label}
                candidates={grouped.get(column.key) ?? []}
                jobTitleById={jobTitleById}
                scoringThreshold={scoringThreshold}
                onSelectCandidate={handleSelectCandidate}
              />
            ))}
          </div>
        </LayoutGroup>
      </section>

      <CandidateDrawer
        candidateId={selectedCandidateId}
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        onStatusUpdated={() => void loadData()}
        onGenerateAssessment={handleGenerateAssessment}
        onScheduleInvite={handleScheduleInvite}
      />
    </div>
  );
}
