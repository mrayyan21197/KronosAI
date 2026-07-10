"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import type { AdminMetrics } from "@/types/admin";
import { AdminSidebar } from "./components/AdminSidebar";
import { AdminHeader } from "./components/AdminHeader";
import { PlatformStatsGrid } from "./components/PlatformStatsGrid";
import { TenantAccordion } from "./components/TenantAccordion";
import { SystemLog } from "./components/SystemLog";
import { ProvisioningFooter } from "./components/ProvisioningFooter";
import { ProvisionTenantDialog } from "./components/ProvisionTenantDialog";
import { CreateHrUserDialog } from "./components/CreateHrUserDialog";

export default function AdminDashboardPage() {
  const [metrics, setMetrics] = useState<AdminMetrics | null>(null);
  const [metricsLoading, setMetricsLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [hrDialogOpen, setHrDialogOpen] = useState(false);
  const [hrDialogOrgId, setHrDialogOrgId] = useState<string | undefined>();
  const [refreshKey, setRefreshKey] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeSection, setActiveSection] = useState<
    "overview" | "directory" | "activity" | "provision"
  >("overview");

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

  return (
    <div className="font-body min-h-screen bg-[#fafaf8] text-[#0a0a0a]">
      <AdminSidebar
        activeSection={activeSection}
        onNavigate={setActiveSection}
        onCreateHr={() => {
          setHrDialogOrgId(undefined);
          setHrDialogOpen(true);
        }}
      />

      <div className="border-b border-[#e5e5e0] bg-[#f5f5f0] px-4 py-3 lg:hidden">
        <div className="flex gap-2 overflow-x-auto">
          {(
            [
              { id: "overview" as const, label: "Overview" },
              { id: "directory" as const, label: "Directory" },
              { id: "activity" as const, label: "Activity" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveSection(item.id);
                document
                  .getElementById(item.id)
                  ?.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
              className={`font-body shrink-0 rounded-full px-4 py-2 text-[10px] font-bold tracking-[0.15em] uppercase ${
                activeSection === item.id
                  ? "bg-[#0a0a0a] text-[#fafaf8]"
                  : "border border-[#e5e5e0] bg-white text-[#737373]"
              }`}
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setHrDialogOrgId(undefined);
              setHrDialogOpen(true);
            }}
            className="font-body shrink-0 rounded-full border border-[#1351AA] bg-[rgba(19,81,170,0.08)] px-4 py-2 text-[10px] font-bold tracking-[0.15em] text-[#1351AA] uppercase"
          >
            Create HR
          </button>
        </div>
      </div>

      <div className="flex min-h-screen flex-col lg:pl-64">
        <AdminHeader
          breadcrumb={["Configuration Engine", "Super Admin", "Directory"]}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onRefresh={() => {
            setRefreshKey((key) => key + 1);
            void loadMetrics();
          }}
        />

        <main className="flex-1 space-y-8 px-6 py-8 pb-36 md:px-8">
          <div>
            <p className="font-body text-[10px] font-bold tracking-[0.25em] text-[#737373] uppercase">
              Root Platform Console
            </p>
            <h2 className="font-heading mt-2 text-4xl font-extrabold tracking-tight text-[#0a0a0a] md:text-5xl">
              Configuration Engine
            </h2>
            <p className="font-body mt-2 max-w-2xl text-sm leading-relaxed text-[#333333]">
              Provision tenants, inspect queue health, and manage enterprise HR
              workspaces from a single administrative surface.
            </p>
          </div>

          {metrics !== null && metrics.provisionedTenants === 0 && (
            <section className="shadow-floating rounded-[32px] border border-[#1351AA]/25 bg-white p-8">
              <p className="font-body text-[10px] font-bold tracking-[0.2em] text-[#1351AA] uppercase">
                Onboarding
              </p>
              <h3 className="font-heading mt-2 text-2xl font-extrabold tracking-tight text-[#0a0a0a]">
                Deploy your first tenant
              </h3>
              <p className="font-body mt-3 max-w-2xl text-sm leading-relaxed text-[#333333]">
                No companies exist yet. Use the sticky Deploy action below to
                provision an organization and its first HR login.
              </p>
            </section>
          )}

          <PlatformStatsGrid metrics={metrics} loading={metricsLoading} />

          <section id="directory" className="scroll-mt-28 space-y-4">
            <div>
              <p className="font-body text-[10px] font-bold tracking-[0.2em] text-[#737373] uppercase">
                Tenant Directory
              </p>
              <h3 className="font-heading mt-2 text-2xl font-extrabold tracking-tight text-[#0a0a0a]">
                Master Enterprise Directory
              </h3>
              <p className="font-body mt-1 text-sm text-[#737373]">
                Expand a tenant card to inspect users, throughput, and recent
                system activity.
              </p>
            </div>
            <TenantAccordion
              refreshKey={refreshKey}
              searchQuery={searchQuery}
              onCreateHrUser={(organizationId) => {
                setHrDialogOrgId(organizationId);
                setHrDialogOpen(true);
              }}
            />
          </section>

          <section id="activity" className="scroll-mt-28">
            <SystemLog refreshKey={refreshKey} />
          </section>
        </main>

        <ProvisioningFooter
          tenantCount={metrics?.provisionedTenants ?? 0}
          onDeploy={() => {
            setActiveSection("provision");
            setDialogOpen(true);
          }}
        />
      </div>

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
    </div>
  );
}
