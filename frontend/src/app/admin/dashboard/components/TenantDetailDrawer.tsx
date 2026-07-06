"use client";

import { useEffect, useState } from "react";
import { UserPlus, X } from "lucide-react";
import { api } from "@/lib/api";
import type { AdminTenant, AdminTenantDetail, AdminTenantUser } from "@/types/admin";

type TenantDetailDrawerProps = {
  tenant: AdminTenant | null;
  detail: AdminTenantDetail | null;
  onClose: () => void;
  onCreateHrUser: (organizationId: string) => void;
};

export function TenantDetailDrawer({
  tenant,
  detail,
  onClose,
  onCreateHrUser,
}: TenantDetailDrawerProps) {
  const [users, setUsers] = useState<AdminTenantUser[]>([]);

  useEffect(() => {
    if (tenant === null) {
      setUsers([]);
      return;
    }

    const tenantId = tenant._id;
    let cancelled = false;

    async function loadUsers() {
      try {
        const { data } = await api.get<{ users: AdminTenantUser[] }>(
          `/api/admin/tenants/${tenantId}/users`,
        );

        if (!cancelled) {
          setUsers(data.users);
        }
      } catch {
        if (!cancelled) {
          setUsers([]);
        }
      }
    }

    void loadUsers();

    return () => {
      cancelled = true;
    };
  }, [tenant]);

  if (tenant === null) {
    return null;
  }

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 border-t border-[#e5e5e0] bg-white shadow-[0_-8px_40px_-8px_rgba(0,0,0,0.12)]">
      <div className="mx-auto max-w-6xl px-6 py-6 md:px-8">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="font-body text-xs font-bold tracking-[0.25em] text-neutral-500 uppercase">
              Tenant Throughput
            </p>
            <h3 className="font-heading text-xl font-extrabold tracking-tight text-[#0a0a0a] uppercase">
              {tenant.name}
            </h3>
            <p className="font-mono mt-1 text-sm text-[#737373]">{tenant.slug}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onCreateHrUser(tenant._id)}
              className="font-body inline-flex items-center gap-2 rounded-full bg-[#1351AA] px-4 py-2 text-xs font-semibold tracking-wider text-white uppercase"
            >
              <UserPlus size={14} />
              Add HR Account
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-[#e5e5e0] p-2 text-[#737373] transition-colors hover:text-[#0a0a0a]"
              aria-label="Close tenant detail"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {detail !== null && (
          <div className="mb-6 grid gap-4 sm:grid-cols-3">
            <MetricCard
              label="Processed Candidates"
              value={detail.totalCandidates}
            />
            <MetricCard
              label="PDF Extraction Volume"
              value={detail.parsedPdfExtractions}
            />
            <MetricCard
              label="OpenRouter Request Est."
              value={detail.openRouterRequestsEstimate}
            />
          </div>
        )}

        <div>
          <p className="font-body mb-3 text-xs font-bold tracking-[0.25em] text-neutral-500 uppercase">
            HR Accounts ({users.length})
          </p>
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
                    <p className="font-body text-sm font-medium text-[#0a0a0a]">
                      {user.name}
                    </p>
                    <p className="font-body text-xs text-[#737373]">
                      {user.email}
                    </p>
                  </div>
                  <span className="font-body rounded-full bg-[rgba(19,81,170,0.1)] px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-[#1351AA] uppercase">
                    {user.role}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

function MetricCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-[32px] border border-[#e5e5e0] bg-[#fafaf8] p-5">
      <p className="font-body text-xs font-bold tracking-[0.2em] text-neutral-500 uppercase">
        {label}
      </p>
      <p className="font-heading mt-2 text-4xl font-extrabold tracking-tighter text-[#0a0a0a]">
        {value}
      </p>
    </div>
  );
}
