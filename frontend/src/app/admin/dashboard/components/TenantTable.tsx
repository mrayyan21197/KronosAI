"use client";

import { format } from "date-fns";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import type { AdminTenant, AdminTenantDetail } from "@/types/admin";

type TenantTableProps = {
  refreshKey: number;
  onRowSelect: (tenant: AdminTenant, detail: AdminTenantDetail | null) => void;
};

const headerCell =
  "font-body px-6 py-4 text-xs font-semibold tracking-[0.15em] text-[#737373] uppercase";

export function TenantTable({
  refreshKey,
  onRowSelect,
}: TenantTableProps) {
  const [tenants, setTenants] = useState<AdminTenant[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchingId, setFetchingId] = useState<string | null>(null);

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

  async function handleRowClick(tenant: AdminTenant) {
    if (fetchingId !== null) {
      return;
    }

    setFetchingId(tenant._id);

    try {
      const { data } = await api.get<{ detail: AdminTenantDetail }>(
        `/api/admin/tenants/${tenant._id}`,
      );
      onRowSelect(tenant, data.detail);
    } catch {
      toast.error("Failed to load tenant throughput metrics");
      onRowSelect(tenant, null);
    } finally {
      setFetchingId(null);
    }
  }

  if (loading) {
    return (
      <div className="space-y-3 p-6">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-14 w-full rounded-xl bg-[#e5e5e0]" />
        ))}
      </div>
    );
  }

  if (tenants.length === 0) {
    return (
      <p className="font-body p-10 text-center text-sm text-[#737373]">
        No enterprise tenants provisioned yet.
      </p>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow className="border-[#e5e5e0] hover:bg-transparent">
          <TableHead className={headerCell}>Organization</TableHead>
          <TableHead className={headerCell}>Tenant Slug</TableHead>
          <TableHead className={headerCell}>Provisioned</TableHead>
          <TableHead className={headerCell}>Root HR Email</TableHead>
          <TableHead className={headerCell}>Vacancies</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {tenants.map((tenant) => {
          const isLoadingRow = fetchingId === tenant._id;

          return (
            <TableRow
              key={tenant._id}
              className="cursor-pointer border-[#e5e5e0] transition-colors hover:bg-[#fafaf8]"
              onClick={() => void handleRowClick(tenant)}
            >
              <TableCell className="px-6 py-5">
                <div className="flex items-center gap-3">
                  <p className="font-heading text-base font-extrabold tracking-tight text-[#0a0a0a]">
                    {tenant.name}
                  </p>
                  <span className="font-body rounded-full border border-[#e5e5e0] bg-[#fafaf8] px-2.5 py-0.5 text-[10px] font-semibold tracking-wider text-[#737373] uppercase">
                    Tenant
                  </span>
                </div>
              </TableCell>
              <TableCell className="font-mono px-6 py-5 text-sm text-[#333333]">
                {tenant.slug}
              </TableCell>
              <TableCell className="font-body px-6 py-5 text-sm font-medium text-[#737373]">
                {format(new Date(tenant.createdAt), "MMM d, yyyy")}
              </TableCell>
              <TableCell className="font-body px-6 py-5 text-sm font-medium text-[#737373]">
                {tenant.rootHrEmail}
              </TableCell>
              <TableCell className="px-6 py-5">
                <div className="flex items-center gap-2">
                  <span className="font-heading text-lg font-extrabold tracking-tight text-[#0a0a0a]">
                    {tenant.activeVacancies}
                  </span>
                  {isLoadingRow && (
                    <Loader2 size={14} className="animate-spin text-[#737373]" />
                  )}
                </div>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
