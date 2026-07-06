"use client";

import Link from "next/link";
import { differenceInDays } from "date-fns";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Loader2, Plus } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { api, type Job } from "@/lib/api";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth.store";
import { AdminTabNav } from "../components/AdminTabNav";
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
  }, [loadJobs]);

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
    <div className="font-body min-h-screen bg-[#fafaf8] text-[#0a0a0a]">
      <header className="border-b border-[#e5e5e0] bg-[#fafaf8]/90 px-6 py-5 backdrop-blur-md md:px-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-body text-xs font-semibold tracking-[0.2em] text-neutral-500 uppercase">
              {organization?.name}
            </p>
            <h1 className="font-heading text-4xl font-extrabold tracking-tight text-[#0a0a0a] md:text-5xl">
              Position Inventory
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/dashboard"
              className="font-body rounded-full border border-[#e5e5e0] bg-white px-5 py-2.5 text-xs font-semibold tracking-wider text-[#0a0a0a] uppercase transition-all duration-200 ease-linear hover:bg-[#f5f5f0]"
            >
              Pipeline Board
            </Link>
            <button
              type="button"
              onClick={() => setDialogOpen(true)}
              className="font-body inline-flex items-center gap-2 rounded-full bg-[#0a0a0a] px-5 py-2.5 text-xs font-semibold tracking-wider text-[#fafaf8] uppercase transition-all duration-200 ease-linear hover:opacity-90"
            >
              <Plus size={16} />
              Post Position
            </button>
          </div>
        </div>
        <div className="mx-auto mt-5 max-w-6xl">
          <AdminTabNav />
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-8 md:px-8">
        <div className="shadow-floating overflow-hidden rounded-[32px] border border-[#e5e5e0] bg-white">
          {loading ? (
            <div className="space-y-3 p-6">
              {Array.from({ length: 5 }).map((_, index) => (
                <Skeleton key={index} className="h-14 w-full bg-[#e5e5e0]" />
              ))}
            </div>
          ) : jobs.length === 0 ? (
            <p className="font-body p-10 text-center text-sm text-[#737373]">
              No active requisitions yet. Post your first position to begin
              intake.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="border-[#e5e5e0] hover:bg-transparent">
                  <TableHead className="font-body px-6 py-4 text-xs font-semibold tracking-[0.2em] text-neutral-500 uppercase">
                    Job Title
                  </TableHead>
                  <TableHead className="font-body px-6 py-4 text-xs font-semibold tracking-[0.2em] text-neutral-500 uppercase">
                    Expiration
                  </TableHead>
                  <TableHead className="font-body px-6 py-4 text-xs font-semibold tracking-[0.2em] text-neutral-500 uppercase">
                    Interviewer
                  </TableHead>
                  <TableHead className="font-body px-6 py-4 text-xs font-semibold tracking-[0.2em] text-neutral-500 uppercase">
                    Status
                  </TableHead>
                  <TableHead className="font-body px-6 py-4 text-xs font-semibold tracking-[0.2em] text-neutral-500 uppercase">
                    Control
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {jobs.map((job) => {
                  const expiration = expirationLabel(job.expiresAt);
                  const isOpen = job.status === "open";
                  const isToggling = togglingIds.has(job._id);

                  return (
                    <TableRow
                      key={job._id}
                      className="border-[#e5e5e0] hover:bg-[#fafaf8]/60"
                    >
                      <TableCell className="px-6 py-5">
                        <p className="font-heading text-base font-bold text-[#0a0a0a]">
                          {job.title}
                        </p>
                      </TableCell>
                      <TableCell className="px-6 py-5">
                        <span
                          className={cn(
                            "font-body inline-flex rounded-full px-3 py-1 text-xs font-semibold tracking-wide uppercase",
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
                            "font-body inline-flex rounded-full px-3 py-1 text-xs font-semibold tracking-wide uppercase",
                            isOpen
                              ? "bg-[rgba(16,185,129,0.1)] text-[#047857]"
                              : "bg-[rgba(115,115,115,0.1)] text-[#404040]",
                          )}
                        >
                          {isOpen ? "Open" : "Closed"}
                        </span>
                      </TableCell>
                      <TableCell className="px-6 py-5">
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={isOpen}
                            disabled={isToggling}
                            onCheckedChange={() => void handleToggleStatus(job)}
                            className="data-checked:bg-[#047857] data-unchecked:bg-[#e5e5e0]"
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

      <CreateJobDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onCreated={() => void loadJobs()}
      />
    </div>
  );
}
