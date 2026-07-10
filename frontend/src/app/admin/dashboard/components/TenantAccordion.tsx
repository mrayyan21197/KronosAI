"use client";

import { format } from "date-fns";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { motion } from "framer-motion";
import {
  Building2,
  ChevronDown,
  Loader2,
  UserPlus,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import type {
  AdminLogEntry,
  AdminTenant,
  AdminTenantDetail,
  AdminTenantUser,
} from "@/types/admin";
import {
  editorialItem,
  editorialStagger,
  editorialEase,
} from "@/components/marketing/motion-config";

type TenantAccordionProps = {
  refreshKey: number;
  searchQuery: string;
  onCreateHrUser: (organizationId: string) => void;
};

const ICON_TONES = [
  "bg-[rgba(19,81,170,0.1)] text-[#1351AA]",
  "bg-[rgba(4,120,87,0.1)] text-[#047857]",
  "bg-[rgba(10,10,10,0.08)] text-[#0a0a0a]",
] as const;

export function TenantAccordion({
  refreshKey,
  searchQuery,
  onCreateHrUser,
}: TenantAccordionProps) {
  const [tenants, setTenants] = useState<AdminTenant[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<AdminTenantDetail | null>(null);
  const [users, setUsers] = useState<AdminTenantUser[]>([]);
  const [logs, setLogs] = useState<AdminLogEntry[]>([]);
  const [loadingExpand, setLoadingExpand] = useState(false);

  const loadTenants = useCallback(async () => {
    setLoading(true);

    try {
      const { data } = await api.get<{ tenants: AdminTenant[] }>(
        "/api/admin/tenants",
      );
      setTenants(data.tenants);
    } catch {
      toast.error("Failed to load enterprise directory");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTenants();
  }, [loadTenants, refreshKey]);

  async function toggleTenant(tenant: AdminTenant) {
    if (expandedId === tenant._id) {
      setExpandedId(null);
      setDetail(null);
      setUsers([]);
      setLogs([]);
      return;
    }

    setExpandedId(tenant._id);
    setLoadingExpand(true);

    try {
      const [detailRes, usersRes, logsRes] = await Promise.all([
        api.get<{ detail: AdminTenantDetail }>(
          `/api/admin/tenants/${tenant._id}`,
        ),
        api.get<{ users: AdminTenantUser[] }>(
          `/api/admin/tenants/${tenant._id}/users`,
        ),
        api.get<{ logs: AdminLogEntry[] }>("/api/admin/logs"),
      ]);

      setDetail(detailRes.data.detail);
      setUsers(usersRes.data.users);
      setLogs(logsRes.data.logs.slice(0, 8));
    } catch {
      toast.error("Failed to load tenant details");
      setDetail(null);
      setUsers([]);
      setLogs([]);
    } finally {
      setLoadingExpand(false);
    }
  }

  const filtered = tenants.filter((tenant) => {
    const q = searchQuery.trim().toLowerCase();
    if (q.length === 0) {
      return true;
    }

    return (
      tenant.name.toLowerCase().includes(q) ||
      tenant.slug.toLowerCase().includes(q) ||
      tenant.rootHrEmail.toLowerCase().includes(q)
    );
  });

  if (loading) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, index) => (
          <Skeleton
            key={index}
            className="h-28 w-full rounded-[32px] bg-[#e5e5e0]"
          />
        ))}
      </div>
    );
  }

  if (filtered.length === 0) {
    return (
      <div className="shadow-floating rounded-[32px] border border-dashed border-[#e5e5e0] bg-white px-8 py-14 text-center">
        <p className="font-body text-sm text-[#737373]">
          {tenants.length === 0
            ? "No enterprise tenants provisioned yet."
            : "No tenants match your search."}
        </p>
      </div>
    );
  }

  return (
    <motion.div
      variants={editorialStagger}
      initial="hidden"
      animate="show"
      className="space-y-4"
    >
      {filtered.map((tenant, index) => {
        const isOpen = expandedId === tenant._id;
        const tone = ICON_TONES[index % ICON_TONES.length];

        return (
          <motion.article
            key={tenant._id}
            variants={editorialItem}
            className={cn(
              "overflow-hidden rounded-[32px] border border-[#e5e5e0] bg-white transition-shadow duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)]",
              isOpen ? "shadow-[0_16px_48px_-8px_rgba(0,0,0,0.12)]" : "shadow-floating",
            )}
          >
            <button
              type="button"
              onClick={() => void toggleTenant(tenant)}
              className="flex w-full items-center gap-5 p-6 text-left"
            >
              <div
                className={cn(
                  "flex size-16 shrink-0 items-center justify-center rounded-[20px]",
                  tone,
                )}
              >
                <Building2 size={36} strokeWidth={1.5} className="size-9" />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-3">
                  <h3 className="font-heading text-xl font-extrabold tracking-tight text-[#0a0a0a]">
                    {tenant.name}
                  </h3>
                  <span className="font-body rounded-full border border-[#e5e5e0] bg-[#fafaf8] px-2.5 py-0.5 text-[10px] font-bold tracking-[0.15em] text-[#737373] uppercase">
                    {tenant.slug}
                  </span>
                </div>
                <p className="font-body mt-1 text-sm text-[#737373]">
                  {tenant.rootHrEmail} ·{" "}
                  {format(new Date(tenant.createdAt), "MMM d, yyyy")} ·{" "}
                  {tenant.activeVacancies} vacancies
                </p>
              </div>

              <motion.span
                animate={{ rotate: isOpen ? 180 : 0 }}
                transition={{ duration: 0.35, ease: editorialEase }}
                className="text-[#737373]"
              >
                <ChevronDown size={20} />
              </motion.span>
            </button>

            <div
              className={cn(
                "grid transition-[grid-template-rows] duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)]",
                isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
              )}
            >
              <div className="overflow-hidden">
                <div className="border-t border-[#e5e5e0] px-6 pt-5 pb-6">
                  {loadingExpand ? (
                    <div className="flex items-center gap-2 text-[#737373]">
                      <Loader2 size={16} className="animate-spin" />
                      <span className="font-body text-sm">
                        Loading tenant systems…
                      </span>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      {detail !== null && (
                        <div className="grid gap-3 sm:grid-cols-3">
                          <MetricChip
                            label="Processed Candidates"
                            value={detail.totalCandidates}
                          />
                          <MetricChip
                            label="PDF Extractions"
                            value={detail.parsedPdfExtractions}
                          />
                          <MetricChip
                            label="OpenRouter Est."
                            value={detail.openRouterRequestsEstimate}
                          />
                        </div>
                      )}

                      <div>
                        <div className="mb-3 flex items-center justify-between gap-3">
                          <p className="font-body text-[10px] font-bold tracking-[0.2em] text-[#737373] uppercase">
                            HR Accounts ({users.length})
                          </p>
                          <button
                            type="button"
                            onClick={() => onCreateHrUser(tenant._id)}
                            className="font-body inline-flex items-center gap-2 rounded-full bg-[#0a0a0a] px-4 py-2 text-[10px] font-bold tracking-[0.15em] text-[#fafaf8] uppercase"
                          >
                            <UserPlus size={12} />
                            Add HR
                          </button>
                        </div>
                        {users.length === 0 ? (
                          <p className="font-body text-sm text-[#737373]">
                            No HR accounts for this organization yet.
                          </p>
                        ) : (
                          <ul className="space-y-2">
                            {users.map((user) => (
                              <li
                                key={user._id}
                                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#e5e5e0] bg-[#fafaf8] px-4 py-3"
                              >
                                <div>
                                  <p className="font-heading text-sm font-extrabold text-[#0a0a0a]">
                                    {user.name}
                                  </p>
                                  <p className="font-body text-xs text-[#737373]">
                                    {user.email}
                                  </p>
                                </div>
                                <span className="font-body rounded-full border border-[#e5e5e0] bg-white px-2.5 py-0.5 text-[10px] font-bold tracking-[0.15em] text-[#737373] uppercase">
                                  {user.role}
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>

                      <div>
                        <p className="font-body mb-3 text-[10px] font-bold tracking-[0.2em] text-[#737373] uppercase">
                          Recent System Logs
                        </p>
                        <div className="scrollbar-none max-h-40 overflow-y-auto rounded-xl border border-[#e5e5e0] bg-[#fafaf8] p-4">
                          {logs.length === 0 ? (
                            <p className="font-body text-sm text-[#737373]">
                              No platform events recorded yet.
                            </p>
                          ) : (
                            <ul className="space-y-2">
                              {logs.map((entry) => (
                                <li
                                  key={entry._id}
                                  className="font-body text-xs leading-relaxed text-[#333333]"
                                >
                                  <span className="font-bold tracking-[0.1em] text-[#737373] uppercase">
                                    [{entry.timestamp}]
                                  </span>{" "}
                                  {entry.message}
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </motion.article>
        );
      })}
    </motion.div>
  );
}

function MetricChip({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-[#e5e5e0] bg-[#fafaf8] p-4">
      <p className="font-body text-[10px] font-bold tracking-[0.15em] text-[#737373] uppercase">
        {label}
      </p>
      <p className="font-heading mt-2 text-2xl font-extrabold tracking-tight text-[#0a0a0a]">
        {value}
      </p>
    </div>
  );
}
