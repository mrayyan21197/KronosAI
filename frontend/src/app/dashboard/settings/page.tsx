"use client";

import { Loader2, ShieldAlert } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Slider } from "@/components/ui/slider";
import { api } from "@/lib/api";
import { useAuthStore } from "@/store/auth.store";
import type { Organization } from "@/types/auth";
import { SpringToggle } from "@/components/editorial/SpringToggle";
import { HrHeader } from "../components/HrHeader";
import { useHrShell } from "../components/hr-shell-context";

const ADMIN_ROLES = new Set(["super_admin", "manager"]);

export default function SettingsPage() {
  const user = useAuthStore((state) => state.user);
  const organization = useAuthStore((state) => state.organization);
  const setOrganization = useAuthStore((state) => state.setOrganization);
  const { refreshToken } = useHrShell();

  const [threshold, setThreshold] = useState(
    organization?.scoringThreshold ?? 70,
  );
  const [piiEnabled, setPiiEnabled] = useState(
    organization?.piiScrubbingEnabled ?? false,
  );
  const [savingThreshold, setSavingThreshold] = useState(false);
  const [savingPii, setSavingPii] = useState(false);

  useEffect(() => {
    if (organization !== null) {
      setThreshold(organization.scoringThreshold);
      setPiiEnabled(organization.piiScrubbingEnabled);
    }
  }, [organization, refreshToken]);

  const canManage = user !== null && ADMIN_ROLES.has(user.role);

  async function patchSettings(
    payload: Partial<
      Pick<Organization, "scoringThreshold" | "piiScrubbingEnabled">
    >,
  ) {
    const { data } = await api.patch<{ organization: Organization }>(
      "/api/organization/settings",
      payload,
    );
    setOrganization(data.organization);
    return data.organization;
  }

  async function handleThresholdCommit(value: number) {
    if (savingThreshold || value === organization?.scoringThreshold) {
      return;
    }

    setSavingThreshold(true);

    try {
      await patchSettings({ scoringThreshold: value });
      toast.success("Auto-shortlist threshold updated");
    } catch {
      setThreshold(organization?.scoringThreshold ?? 70);
      toast.error("Failed to update threshold");
    } finally {
      setSavingThreshold(false);
    }
  }

  async function handlePiiToggle(checked: boolean) {
    if (savingPii) {
      return;
    }

    setSavingPii(true);
    setPiiEnabled(checked);

    try {
      await patchSettings({ piiScrubbingEnabled: checked });
      toast.success(
        checked
          ? "PII anonymization firewall enabled"
          : "PII anonymization firewall disabled",
      );
    } catch {
      setPiiEnabled(organization?.piiScrubbingEnabled ?? false);
      toast.error("Failed to update PII settings");
    } finally {
      setSavingPii(false);
    }
  }

  return (
    <>
      <HrHeader />

      <main className="flex-1 space-y-6 px-6 py-8 md:px-8">
        <div>
          <p className="font-body text-[10px] font-bold tracking-[0.25em] text-[#737373] uppercase">
            {organization?.name}
          </p>
          <h2 className="font-heading mt-2 text-4xl font-extrabold tracking-tight text-[#0a0a0a] md:text-5xl">
            Organization Settings
          </h2>
          <p className="font-body mt-2 max-w-2xl text-sm text-[#333333]">
            Configure shortlist automation and PII scrubbing for this workspace.
          </p>
        </div>

        {!canManage ? (
          <div className="shadow-floating flex flex-col items-center rounded-[32px] border border-[#e5e5e0] bg-white px-8 py-16 text-center">
            <ShieldAlert
              size={32}
              strokeWidth={1.5}
              className="mb-4 text-[#737373]"
            />
            <h3 className="font-heading text-2xl font-extrabold tracking-tight text-[#0a0a0a]">
              Access Restricted
            </h3>
            <p className="font-body mt-3 max-w-md text-sm leading-relaxed text-[#737373]">
              Organization configuration is limited to super administrators and
              managers. Contact your workspace admin if you need changes to
              processing rules.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            <section className="shadow-floating rounded-[32px] border border-[#e5e5e0] bg-white p-8">
              <p className="font-body text-[10px] font-bold tracking-[0.2em] text-[#737373] uppercase">
                Auto-Shortlist Threshold
              </p>
              <p className="font-body mt-2 max-w-2xl text-sm leading-relaxed text-[#333333]">
                Candidates scoring at or above this fit minimum are automatically
                moved to the Shortlisted lane. Scores below remain in Evaluated
                for manual review.
              </p>

              <div className="mt-8 max-w-xl">
                <Slider
                  value={threshold}
                  onValueChange={setThreshold}
                  onValueCommit={handleThresholdCommit}
                  disabled={savingThreshold}
                  min={0}
                  max={100}
                  step={1}
                />
                {savingThreshold && (
                  <p className="font-body mt-4 flex items-center gap-2 text-xs text-[#737373]">
                    <Loader2 size={14} className="animate-spin" />
                    Saving threshold…
                  </p>
                )}
              </div>
            </section>

            <section className="shadow-floating rounded-[32px] border border-[#e5e5e0] bg-white p-8">
              <div className="flex flex-wrap items-start justify-between gap-6">
                <div className="max-w-2xl">
                  <p className="font-body text-[10px] font-bold tracking-[0.2em] text-[#737373] uppercase">
                    PII Anonymization Firewall
                  </p>
                  <p className="font-body mt-2 text-sm leading-relaxed text-[#333333]">
                    When enabled, incoming resume text is scrubbed of names,
                    contact details, and locations before AI evaluation—reducing
                    structural hiring bias during parsing.
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <SpringToggle
                    checked={piiEnabled}
                    disabled={savingPii}
                    aria-label="Toggle PII anonymization"
                    onCheckedChange={(checked) => void handlePiiToggle(checked)}
                  />
                  {savingPii && (
                    <Loader2 size={16} className="animate-spin text-[#737373]" />
                  )}
                </div>
              </div>
              <p className="font-body mt-4 text-[10px] font-bold tracking-[0.15em] text-[#737373] uppercase">
                Status:{" "}
                <span className={piiEnabled ? "text-[#047857]" : "text-[#404040]"}>
                  {piiEnabled ? "Active" : "Inactive"}
                </span>
              </p>
            </section>
          </div>
        )}
      </main>
    </>
  );
}
