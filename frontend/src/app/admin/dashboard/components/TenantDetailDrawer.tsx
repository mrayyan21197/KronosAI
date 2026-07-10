"use client";

import { useEffect, useState } from "react";
import { UserPlus } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { api } from "@/lib/api";
import type { AdminTenant, AdminTenantDetail, AdminTenantUser } from "@/types/admin";

type TenantDetailDrawerProps = {
  tenant: AdminTenant | null;
  detail: AdminTenantDetail | null;
  onClose: () => void;
  onCreateHrUser: (organizationId: string) => void;
};

const sectionLabel =
  "font-body text-xs font-semibold tracking-[0.15em] text-[#737373] uppercase";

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

  return (
    <Sheet
      open={tenant !== null}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <SheetContent
        side="right"
        className="shadow-floating max-w-xl overflow-y-auto rounded-l-[32px] border-l border-[#e5e5e0] bg-white p-8 sm:max-w-xl"
      >
        {tenant !== null && (
          <>
            <SheetHeader className="border-b border-[#e5e5e0] pb-6">
              <p className={sectionLabel}>Tenant Throughput</p>
              <SheetTitle className="font-heading text-2xl font-extrabold tracking-tight text-[#0a0a0a]">
                {tenant.name}
              </SheetTitle>
              <SheetDescription className="font-mono text-sm text-[#737373]">
                {tenant.slug}
              </SheetDescription>
            </SheetHeader>

            <div className="mt-6 space-y-8">
              {detail !== null && (
                <section className="grid gap-4 sm:grid-cols-3">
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
                </section>
              )}

              <section>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <p className={sectionLabel}>
                    HR Accounts ({users.length})
                  </p>
                  <button
                    type="button"
                    onClick={() => onCreateHrUser(tenant._id)}
                    className="font-body inline-flex items-center gap-2 rounded-full bg-[#0a0a0a] px-4 py-2 text-xs font-semibold tracking-wider text-[#fafaf8] uppercase transition-opacity hover:opacity-90"
                  >
                    <UserPlus size={14} />
                    Add HR Account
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
                          <p className="font-heading text-sm font-extrabold tracking-tight text-[#0a0a0a]">
                            {user.name}
                          </p>
                          <p className="font-body text-xs text-[#737373]">
                            {user.email}
                          </p>
                        </div>
                        <span className="font-body rounded-full border border-[#e5e5e0] bg-white px-2.5 py-0.5 text-[10px] font-semibold tracking-wider text-[#737373] uppercase">
                          {user.role}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

function MetricCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-[32px] border border-[#e5e5e0] bg-[#fafaf8] p-5">
      <p className="font-body text-xs font-semibold tracking-[0.15em] text-[#737373] uppercase">
        {label}
      </p>
      <p className="font-heading mt-2 text-3xl font-extrabold tracking-tight text-[#0a0a0a] sm:text-4xl">
        {value}
      </p>
    </div>
  );
}
