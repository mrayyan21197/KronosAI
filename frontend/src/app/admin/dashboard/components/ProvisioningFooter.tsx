"use client";

import { Building2 } from "lucide-react";
import { DeployButton } from "./DeployButton";

type ProvisioningFooterProps = {
  onDeploy: () => void;
  tenantCount: number;
};

export function ProvisioningFooter({
  onDeploy,
  tenantCount,
}: ProvisioningFooterProps) {
  return (
    <footer className="sticky bottom-0 z-20 border-t border-[#e5e5e0] bg-[rgba(250,250,248,0.75)] backdrop-blur-md">
      <div className="px-6 py-4 md:px-8">
        <div className="shadow-floating flex flex-col gap-4 rounded-[28px] border border-[#e5e5e0] bg-white/80 p-4 backdrop-blur-md sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex items-start gap-3">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-[rgba(10,10,10,0.06)] text-[#0a0a0a]">
              <Building2 size={22} strokeWidth={1.75} />
            </div>
            <div>
              <p className="font-body text-[10px] font-bold tracking-[0.2em] text-[#737373] uppercase">
                Provisioning Panel
              </p>
              <p className="font-heading mt-1 text-lg font-extrabold tracking-tight text-[#0a0a0a]">
                Deploy New Tenant Workspace
              </p>
              <p className="font-body mt-0.5 text-sm text-[#737373]">
                {tenantCount} active enterprise{" "}
                {tenantCount === 1 ? "tenant" : "tenants"} on platform
              </p>
            </div>
          </div>

          <div className="w-full sm:max-w-xs">
            <DeployButton
              defaultLabel="DEPLOY"
              onClick={onDeploy}
            />
          </div>
        </div>
      </div>
    </footer>
  );
}
