"use client";

import { differenceInDays } from "date-fns";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Briefcase, Loader2, Plus } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { api, type Job } from "@/lib/api";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth.store";
import { SpringToggle } from "@/components/editorial/SpringToggle";
import { HrHeader } from "../components/HrHeader";
import { useHrShell } from "../components/hr-shell-context";
import { CreateJobDialog } from "./components/CreateJobDialog";

function expirationLabel(expiresAt: string): { text: string; expired: boolean } {
  const days = differenceInDays(new Date(expiresAt), new Date());

  if (days < 0) {
    return { text: "Expired", expired: true };
  }

  if (days === 0) {
    return { text: "Expires today", expired: false };
  }

  return { text: `${days}d remaining`, expired: false };
}

export default function JobsPage() {
  const organization = useAuthStore((state) => state.organization);
  const { searchQuery, refreshToken } = useHrShell();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [togglingIds, setTogglingIds] = useState<Set<string>>(new Set());

  const loadJobs = useCallback(async () => {
    setLoading(true);

    try {
      const { data } = await api.get<{ jobs: Job[] }>("/api/jobs");
      setJobs(data.jobs);
    } catch {
      toast.error("Failed to load position inventory");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadJobs();
  }, [loadJobs, refreshToken]);

  const filteredJobs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q.length === 0) {
      return jobs;
    }

    return jobs.filter(
      (job) =>
        job.title.toLowerCase().includes(q) ||
        job.assignedInterviewerEmail.toLowerCase().includes(q) ||
        job.status.toLowerCase().includes(q),
    );
  }, [jobs, searchQuery]);

  async function handleToggleStatus(job: Job) {
    if (togglingIds.has(job._id)) {
      return;
    }

    setTogglingIds((prev) => new Set(prev).add(job._id));

    const nextStatus = job.status === "open" ? "closed" : "open";

    setJobs((current) =>
      current.map((item) =>
        item._id === job._id ? { ...item, status: nextStatus } : item,
      ),
    );

    try {
      const { data } = await api.patch<{ job: Job }>(
        `/api/jobs/${job._id}/status`,
      );
      setJobs((current) =>
        current.map((item) =>
          item._id === job._id ? { ...item, status: data.job.status } : item,
        ),
      );
      toast.success(
        data.job.status === "open" ? "Position reopened" : "Position closed",
      );
    } catch {
      setJobs((current) =>
        current.map((item) =>
          item._id === job._id ? { ...item, status: job.status } : item,
        ),
      );
      toast.error("Failed to update position status");
    } finally {
      setTogglingIds((prev) => {
        const next = new Set(prev);
        next.delete(job._id);
        return next;
      });
    }
  }

  return (
    <>
      <HrHeader
        onPrimaryAction={() => setDialogOpen(true)}
        primaryActionLabel="Post Position"
      />

      <main className="flex-1 space-y-6 px-6 py-8 pb-36 md:px-8">
        <div>
          <p className="font-body text-[10px] font-bold tracking-[0.25em] text-[#737373] uppercase">
            {organization?.name}
          </p>
          <h2 className="font-heading mt-2 text-4xl font-extrabold tracking-tight text-[#0a0a0a] md:text-5xl">
            Position Inventory
          </h2>
          <p className="font-body mt-2 text-sm text-[#333333]">
            Open and close requisitions, route interviewers, and track lifespan.
          </p>
        </div>

        <div className="shadow-floating overflow-hidden rounded-[32px] border border-[#e5e5e0] bg-white">
          {loading ? (
            <div className="space-y-3 p-6">
              {Array.from({ length: 5 }).map((_, index) => (
                <Skeleton
                  key={index}
                  className="h-14 w-full rounded-xl bg-[#e5e5e0]"
                />
              ))}
            </div>
          ) : filteredJobs.length === 0 ? (
            <p className="font-body p-10 text-center text-sm text-[#737373]">
              {jobs.length === 0
                ? "No active requisitions yet. Post your first position to begin intake."
                : "No positions match your search."}
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="border-[#e5e5e0] hover:bg-transparent">
                  <TableHead className="font-body px-6 py-4 text-[10px] font-bold tracking-[0.2em] text-[#737373] uppercase">
                    Job Title
                  </TableHead>
                  <TableHead className="font-body px-6 py-4 text-[10px] font-bold tracking-[0.2em] text-[#737373] uppercase">
                    Expiration
                  </TableHead>
                  <TableHead className="font-body px-6 py-4 text-[10px] font-bold tracking-[0.2em] text-[#737373] uppercase">
                    Interviewer
                  </TableHead>
                  <TableHead className="font-body px-6 py-4 text-[10px] font-bold tracking-[0.2em] text-[#737373] uppercase">
                    Status
                  </TableHead>
                  <TableHead className="font-body px-6 py-4 text-[10px] font-bold tracking-[0.2em] text-[#737373] uppercase">
                    Control
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredJobs.map((job) => {
                  const expiration = expirationLabel(job.expiresAt);
                  const isOpen = job.status === "open";
                  const isToggling = togglingIds.has(job._id);

                  return (
                    <TableRow
                      key={job._id}
                      className="border-[#e5e5e0] transition-colors hover:bg-[#fafaf8]"
                    >
                      <TableCell className="px-6 py-5">
                        <p className="font-heading text-base font-extrabold tracking-tight text-[#0a0a0a]">
                          {job.title}
                        </p>
                      </TableCell>
                      <TableCell className="px-6 py-5">
                        <span
                          className={cn(
                            "font-body inline-flex rounded-full px-3 py-1 text-[10px] font-bold tracking-[0.15em] uppercase",
                            expiration.expired
                              ? "bg-red-50 text-red-700"
                              : "bg-[#f5f5f0] text-[#737373]",
                          )}
                        >
                          {expiration.text}
                        </span>
                      </TableCell>
                      <TableCell className="font-body px-6 py-5 text-sm font-medium text-[#737373]">
                        {job.assignedInterviewerEmail}
                      </TableCell>
                      <TableCell className="px-6 py-5">
                        <span
                          className={cn(
                            "font-body inline-flex rounded-full px-3 py-1 text-[10px] font-bold tracking-[0.15em] uppercase",
                            isOpen
                              ? "bg-[rgba(4,120,87,0.1)] text-[#047857]"
                              : "bg-[rgba(115,115,115,0.1)] text-[#404040]",
                          )}
                        >
                          {isOpen ? "Open" : "Closed"}
                        </span>
                      </TableCell>
                      <TableCell className="px-6 py-5">
                        <div className="flex items-center gap-2">
                          <SpringToggle
                            checked={isOpen}
                            disabled={isToggling}
                            aria-label={`Toggle ${job.title} status`}
                            onCheckedChange={() => void handleToggleStatus(job)}
                          />
                          {isToggling && (
                            <Loader2
                              size={16}
                              className="animate-spin text-[#737373]"
                            />
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </div>
      </main>

      <footer className="sticky bottom-0 z-20 border-t border-[#e5e5e0] bg-[rgba(250,250,248,0.75)] backdrop-blur-md">
        <div className="px-6 py-4 md:px-8">
          <div className="shadow-floating flex flex-col gap-4 rounded-[28px] border border-[#e5e5e0] bg-white/80 p-4 backdrop-blur-md sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div className="flex items-start gap-3">
              <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-[rgba(4,120,87,0.1)] text-[#047857]">
                <Briefcase size={22} strokeWidth={1.75} />
              </div>
              <div>
                <p className="font-body text-[10px] font-bold tracking-[0.2em] text-[#737373] uppercase">
                  Requisition Panel
                </p>
                <p className="font-heading mt-1 text-lg font-extrabold tracking-tight text-[#0a0a0a]">
                  Publish New Position
                </p>
                <p className="font-body mt-0.5 text-sm text-[#737373]">
                  {jobs.filter((job) => job.status === "open").length} open ·{" "}
                  {jobs.length} total
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setDialogOpen(true)}
              className="font-body inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#0a0a0a] px-5 py-5 text-xs font-bold tracking-[0.15em] text-[#fafaf8] uppercase transition-opacity hover:opacity-90 sm:w-auto sm:min-w-[220px]"
            >
              <Plus size={16} />
              Post Position
            </button>
          </div>
        </div>
      </footer>

      <CreateJobDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onCreated={() => void loadJobs()}
      />
    </>
  );
}
