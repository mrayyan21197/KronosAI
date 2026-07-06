"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { UserPlus, Building2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { useAuthStore } from "@/store/auth.store";
import type { AdminMetrics, AdminTenant, AdminTenantDetail } from "@/types/admin";
import { ProvisionTenantDialog } from "./components/ProvisionTenantDialog";
import { CreateHrUserDialog } from "./components/CreateHrUserDialog";
import { TenantTable } from "./components/TenantTable";
import { SystemLog } from "./components/SystemLog";
import { TenantDetailDrawer } from "./components/TenantDetailDrawer";

const METRIC_CARDS = [
  {
    key: "provisionedTenants" as const,
    label: "Provisioned Enterprise Tenants",
  },
  {
    key: "globalIngestedResumes" as const,
    label: "Global Ingested Resumes",
  },
  {
    key: "activeBullmqQueueRuntimes" as const,
    label: "Active BullMQ Queue Runtimes",
  },
];

export default function AdminDashboardPage() {
  const sessionOrganization = useAuthStore((state) => state.organization);
  const [metrics, setMetrics] = useState<AdminMetrics | null>(null);
  const [metricsLoading, setMetricsLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [hrDialogOpen, setHrDialogOpen] = useState(false);
  const [hrDialogOrgId, setHrDialogOrgId] = useState<string | undefined>();
  const [refreshKey, setRefreshKey] = useState(0);
  const [selectedTenant, setSelectedTenant] = useState<AdminTenant | null>(
    null,
  );
  const [selectedDetail, setSelectedDetail] = useState<AdminTenantDetail | null>(
    null,
  );

  const loadMetrics = useCallback(async () => {
    setMetricsLoading(true);

    try {
      const { data } = await api.get<{ metrics: AdminMetrics }>(
        "/api/admin/metrics",
      );
      setMetrics(data.metrics);
    } catch {
      toast.error("Failed to load platform metrics");
    } finally {
      setMetricsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMetrics();
  }, [loadMetrics, refreshKey]);

  function handleProvisioned() {
    setRefreshKey((key) => key + 1);
    void loadMetrics();
  }

  function handleRowSelect(
    tenant: AdminTenant,
    detail: AdminTenantDetail | null,
  ) {
    setSelectedTenant(tenant);
    setSelectedDetail(detail);
  }

  return (
    <div className="font-body min-h-screen bg-[#fafaf8] pb-32 text-[#0a0a0a]">
      <header className="border-b border-[#e5e5e0] bg-[#fafaf8]/90 px-6 py-5 backdrop-blur-md md:px-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-body text-xs font-bold tracking-[0.25em] text-[#1351AA] uppercase">
              Root Platform Console
            </p>
            <h1 className="font-heading text-4xl font-extrabold tracking-tight text-[#0a0a0a] uppercase md:text-5xl">
              Super-Admin Directory
            </h1>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/dashboard"
              className="font-body rounded-full border border-[#e5e5e0] bg-white px-5 py-2.5 text-xs font-semibold tracking-wider text-[#0a0a0a] uppercase transition-all duration-200 ease-linear hover:bg-[#f5f5f0]"
            >
              HR Workspace
            </Link>
            <button
              type="button"
              onClick={() => {
                setHrDialogOrgId(undefined);
                setHrDialogOpen(true);
              }}
              className="font-body inline-flex items-center gap-2 rounded-full border border-[#1351AA] bg-[rgba(19,81,170,0.1)] px-5 py-2.5 text-xs font-semibold tracking-wider text-[#1351AA] uppercase transition-all duration-200 ease-linear hover:bg-[rgba(19,81,170,0.15)]"
            >
              <UserPlus size={16} />
              Create HR Account
            </button>
            <button
              type="button"
              onClick={() => setDialogOpen(true)}
              className="font-body inline-flex items-center gap-2 rounded-full bg-[#0a0a0a] px-5 py-2.5 text-xs font-semibold tracking-wider text-[#fafaf8] uppercase transition-all duration-200 ease-linear hover:opacity-90"
            >
              <Building2 size={16} />
              New Company
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-8 px-6 py-8 md:px-8">
        {metrics !== null && metrics.provisionedTenants === 0 && (
          <section className="shadow-floating rounded-[32px] border border-[#1351AA]/30 bg-[rgba(19,81,170,0.06)] p-8">
            <h2 className="font-heading text-2xl font-extrabold tracking-tight text-[#0a0a0a] uppercase">
              Get started
            </h2>
            <p className="font-body mt-3 max-w-2xl text-sm leading-relaxed text-[#737373]">
              No companies exist in the platform yet. Create your first company
              and its first HR login using the button below — then you can add
              more HR accounts anytime.
            </p>
            <button
              type="button"
              onClick={() => setDialogOpen(true)}
              className="font-body mt-6 inline-flex items-center gap-2 rounded-full bg-[#0a0a0a] px-6 py-3 text-xs font-semibold tracking-wider text-[#fafaf8] uppercase"
            >
              <Building2 size={16} />
              Create Company + First HR User
            </button>
          </section>
        )}

        {sessionOrganization !== null &&
          metrics !== null &&
          metrics.provisionedTenants > 0 && (
            <section className="rounded-[32px] border border-[#e5e5e0] bg-white px-6 py-4">
              <p className="font-body text-sm text-[#737373]">
                Your workspace:{" "}
                <span className="font-semibold text-[#0a0a0a]">
                  {sessionOrganization.name}
                </span>{" "}
                — use{" "}
                <button
                  type="button"
                  onClick={() => setHrDialogOpen(true)}
                  className="font-semibold text-[#1351AA] underline-offset-2 hover:underline"
                >
                  Create HR Account
                </button>{" "}
                to add team logins for this company.
              </p>
            </section>
          )}

        <section className="grid gap-4 md:grid-cols-2">
          <button
            type="button"
            onClick={() => setDialogOpen(true)}
            className="shadow-floating order-1 rounded-[32px] border border-[#e5e5e0] bg-white p-6 text-left transition-all hover:border-[#0a0a0a]/20 md:order-none"
          >
            <Building2 size={24} className="mb-3 text-[#0a0a0a]" strokeWidth={1.75} />
            <h2 className="font-heading text-lg font-bold text-[#0a0a0a]">
              New Company + First HR User
            </h2>
            <p className="font-body mt-2 text-sm leading-relaxed text-[#737373]">
              {metrics?.provisionedTenants === 0
                ? "Start here — create a company and its first HR login in one step."
                : "Provision another tenant organization and its first HR account."}
            </p>
          </button>
          <button
            type="button"
            onClick={() => {
              setHrDialogOrgId(undefined);
              setHrDialogOpen(true);
            }}
            className="shadow-floating order-2 rounded-[32px] border border-[#e5e5e0] bg-white p-6 text-left transition-all hover:border-[#1351AA]/30 md:order-none"
          >
            <UserPlus size={24} className="mb-3 text-[#1351AA]" strokeWidth={1.75} />
            <h2 className="font-heading text-lg font-bold text-[#0a0a0a]">
              Create HR Account
            </h2>
            <p className="font-body mt-2 text-sm leading-relaxed text-[#737373]">
              {sessionOrganization !== null
                ? `Add HR or manager logins to ${sessionOrganization.name} or another company.`
                : "Add an HR or manager login once a company exists."}
            </p>
          </button>
        </section>

        <section className="grid gap-4 md:grid-cols-3">
          {METRIC_CARDS.map((card) => (
            <div
              key={card.key}
              className="shadow-floating rounded-[32px] border border-[#e5e5e0] bg-white p-6"
            >
              {metricsLoading || metrics === null ? (
                <>
                  <Skeleton className="mb-4 h-3 w-40 bg-[#e5e5e0]" />
                  <Skeleton className="h-12 w-16 bg-[#e5e5e0]" />
                </>
              ) : (
                <>
                  <p className="font-body text-xs font-bold tracking-[0.25em] text-neutral-500 uppercase">
                    {card.label}
                  </p>
                  <p className="font-heading mt-3 text-5xl leading-none font-extrabold tracking-tighter text-[#0a0a0a]">
                    {metrics[card.key]}
                  </p>
                </>
              )}
            </div>
          ))}
        </section>

        <section className="shadow-floating overflow-hidden rounded-[32px] border border-[#e5e5e0] bg-white">
          <div className="border-b border-[#e5e5e0] px-6 py-5">
            <h2 className="font-heading text-xl font-extrabold tracking-tight text-[#0a0a0a] uppercase">
              Master Enterprise Directory
            </h2>
            <p className="font-body mt-1 text-sm text-[#737373]">
              Click a row to inspect tenant throughput and processing metrics.
            </p>
          </div>
          <TenantTable
            refreshKey={refreshKey}
            onRowSelect={handleRowSelect}
          />
        </section>

        <SystemLog refreshKey={refreshKey} />
      </main>

      <ProvisionTenantDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onProvisioned={handleProvisioned}
      />

      <CreateHrUserDialog
        open={hrDialogOpen}
        onOpenChange={setHrDialogOpen}
        onCreated={handleProvisioned}
        preselectedOrganizationId={hrDialogOrgId}
        onNeedCompany={() => setDialogOpen(true)}
      />

      <TenantDetailDrawer
        tenant={selectedTenant}
        detail={selectedDetail}
        onClose={() => {
          setSelectedTenant(null);
          setSelectedDetail(null);
        }}
        onCreateHrUser={(organizationId) => {
          setHrDialogOrgId(organizationId);
          setHrDialogOpen(true);
        }}
      />
    </div>
  );
}
