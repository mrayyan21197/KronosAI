"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Slider } from "@/components/ui/slider";
import { api } from "@/lib/api";
import type { ProvisionTenantResponse } from "@/types/admin";
import {
  defaultProvisionValues,
  provisionTenantSchema,
  type ProvisionTenantFormValues,
} from "./provision-tenant-schema";
import { FloatingLabelInput } from "./FloatingLabelInput";
import { DeployButton, type DeployButtonState } from "./DeployButton";

type ProvisionTenantDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onProvisioned: () => void;
};

export function ProvisionTenantDialog({
  open,
  onOpenChange,
  onProvisioned,
}: ProvisionTenantDialogProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [deployState, setDeployState] = useState<DeployButtonState>("default");

  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ProvisionTenantFormValues>({
    resolver: zodResolver(provisionTenantSchema),
    defaultValues: defaultProvisionValues,
  });

  const organizationName = watch("organizationName");
  const organizationNameReg = register("organizationName");
  const slugReg = register("slug");
  const adminNameReg = register("adminName");
  const adminEmailReg = register("adminEmail");
  const adminPasswordReg = register("adminPassword");

  function slugifyName(value: string): string {
    return value
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "");
  }

  async function onSubmit(values: ProvisionTenantFormValues) {
    setDeployState("loading");

    try {
      await api.post<ProvisionTenantResponse>(
        "/api/admin/provisions/tenant",
        values,
      );
      setDeployState("success");
      toast.success(`Tenant '${values.slug}' provisioned successfully`);

      window.setTimeout(() => {
        reset(defaultProvisionValues);
        setDeployState("default");
        onOpenChange(false);
        onProvisioned();
      }, 900);
    } catch {
      setDeployState("default");
      toast.error("Failed to provision tenant");
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!isSubmitting && deployState !== "loading") {
          onOpenChange(nextOpen);
          if (!nextOpen) {
            reset(defaultProvisionValues);
            setDeployState("default");
          }
        }
      }}
    >
      <DialogContent
        showCloseButton={!isSubmitting && deployState !== "loading"}
        className="shadow-floating max-h-[90vh] overflow-y-auto rounded-[32px] border border-[#e5e5e0] bg-white p-8 sm:max-w-2xl"
      >
        <DialogHeader>
          <DialogTitle className="font-heading text-2xl font-extrabold tracking-tight text-[#0a0a0a]">
            Provision Tenant Workspace
          </DialogTitle>
          <DialogDescription className="font-body text-sm text-[#333333]">
            Create a new organization and its first HR login. Payload structure
            is unchanged — presentation only.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-8">
          <fieldset className="space-y-5">
            <legend className="font-body mb-2 text-[10px] font-bold tracking-[0.25em] text-[#737373] uppercase">
              Section 1 — Corporate Entity Settings
            </legend>

            <FloatingLabelInput
              label="Organization Name"
              disabled={isSubmitting}
              error={errors.organizationName?.message}
              {...organizationNameReg}
              onChange={(event) => {
                void organizationNameReg.onChange(event);
              }}
            />

            <div>
              <FloatingLabelInput
                label="Unique Organization Slug"
                disabled={isSubmitting}
                error={errors.slug?.message}
                className="font-mono"
                {...slugReg}
                onChange={(event) => {
                  void slugReg.onChange(event);
                }}
              />
              {organizationName.length > 0 && (
                <p className="font-body mt-1 text-xs text-[#737373]">
                  Suggested: {slugifyName(organizationName)}
                </p>
              )}
            </div>

            <div>
              <p className="font-body mb-2 text-[10px] font-bold tracking-[0.25em] text-[#737373] uppercase">
                Initial Shortlist Threshold
              </p>
              <Controller
                control={control}
                name="scoringThreshold"
                render={({ field }) => (
                  <Slider
                    value={field.value}
                    onValueChange={field.onChange}
                    disabled={isSubmitting}
                    min={0}
                    max={100}
                    readoutLabel={(v) => `${v}% MATCH MINIMUM`}
                  />
                )}
              />
              {errors.scoringThreshold && (
                <p className="font-body mt-1.5 text-xs text-red-600">
                  {errors.scoringThreshold.message}
                </p>
              )}
            </div>
          </fieldset>

          <fieldset className="space-y-5">
            <legend className="font-body mb-2 text-[10px] font-bold tracking-[0.25em] text-[#737373] uppercase">
              Section 2 — Root HR Admin Account
            </legend>

            <FloatingLabelInput
              label="HR Administrator Name"
              disabled={isSubmitting}
              error={errors.adminName?.message}
              {...adminNameReg}
              onChange={(event) => {
                void adminNameReg.onChange(event);
              }}
            />

            <FloatingLabelInput
              label="HR Administrator Business Email"
              type="email"
              disabled={isSubmitting}
              error={errors.adminEmail?.message}
              {...adminEmailReg}
              onChange={(event) => {
                void adminEmailReg.onChange(event);
              }}
            />

            <div className="relative">
              <FloatingLabelInput
                label="Temporary System Secure Password"
                type={showPassword ? "text" : "password"}
                disabled={isSubmitting}
                error={errors.adminPassword?.message}
                className="pr-12"
                {...adminPasswordReg}
                onChange={(event) => {
                  void adminPasswordReg.onChange(event);
                }}
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                disabled={isSubmitting}
                className="absolute top-[1.15rem] right-4 text-[#737373] hover:text-[#0a0a0a]"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <EyeOff size={18} strokeWidth={1.75} />
                ) : (
                  <Eye size={18} strokeWidth={1.75} />
                )}
              </button>
            </div>
          </fieldset>

          <DeployButton
            type="submit"
            state={deployState}
            disabled={isSubmitting}
          />
        </form>
      </DialogContent>
    </Dialog>
  );
}
