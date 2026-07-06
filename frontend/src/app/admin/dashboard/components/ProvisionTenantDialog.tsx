"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Loader2 } from "lucide-react";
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
import { cn } from "@/lib/utils";
import type { ProvisionTenantResponse } from "@/types/admin";
import {
  defaultProvisionValues,
  provisionTenantSchema,
  type ProvisionTenantFormValues,
} from "./provision-tenant-schema";

type ProvisionTenantDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onProvisioned: () => void;
};

const fieldClassName =
  "font-body h-12 w-full rounded-xl border border-[#e5e5e0] bg-white px-4 text-sm text-[#0a0a0a] outline-none transition-all placeholder:text-[#737373] focus:border-transparent focus:ring-2 focus:ring-[#0a0a0a] focus:ring-offset-0 disabled:cursor-not-allowed disabled:opacity-50";

export function ProvisionTenantDialog({
  open,
  onOpenChange,
  onProvisioned,
}: ProvisionTenantDialogProps) {
  const [showPassword, setShowPassword] = useState(false);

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
    try {
      await api.post<ProvisionTenantResponse>(
        "/api/admin/provisions/tenant",
        values,
      );
      toast.success(`Tenant '${values.slug}' provisioned successfully`);
      reset(defaultProvisionValues);
      onOpenChange(false);
      onProvisioned();
    } catch {
      toast.error("Failed to provision tenant");
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!isSubmitting) {
          onOpenChange(nextOpen);
          if (!nextOpen) {
            reset(defaultProvisionValues);
          }
        }
      }}
    >
      <DialogContent
        showCloseButton={!isSubmitting}
        className="shadow-floating max-h-[90vh] overflow-y-auto rounded-[32px] border border-[#e5e5e0] bg-white p-8 sm:max-w-2xl"
      >
        <DialogHeader>
          <DialogTitle className="font-heading text-2xl font-extrabold tracking-tight text-[#0a0a0a] uppercase">
            New Company + First HR User
          </DialogTitle>
          <DialogDescription className="font-body text-sm text-[#737373]">
            Create a new organization and its first HR login in one step. To add
            more HR users to an existing company, use &quot;Create HR
            Account&quot; instead.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-8">
          <fieldset className="space-y-5">
            <legend className="font-body mb-2 text-xs font-bold tracking-[0.25em] text-neutral-500 uppercase">
              Section 1 — Corporate Entity Settings
            </legend>

            <div>
              <label
                htmlFor="organizationName"
                className="font-body mb-2 block text-xs font-bold tracking-[0.25em] text-neutral-500 uppercase"
              >
                Organization Name
              </label>
              <input
                id="organizationName"
                {...register("organizationName")}
                disabled={isSubmitting}
                className={fieldClassName}
                placeholder="Acme Corporation"
              />
              {errors.organizationName && (
                <p className="font-body mt-1.5 text-xs text-red-600">
                  {errors.organizationName.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="slug"
                className="font-body mb-2 block text-xs font-bold tracking-[0.25em] text-neutral-500 uppercase"
              >
                Unique Organization Slug
              </label>
              <input
                id="slug"
                {...register("slug")}
                disabled={isSubmitting}
                className={cn(fieldClassName, "font-mono")}
                placeholder="acme-corp"
              />
              {errors.slug && (
                <p className="font-body mt-1.5 text-xs text-red-600">
                  {errors.slug.message}
                </p>
              )}
              {organizationName.length > 0 && (
                <p className="font-body mt-1 text-xs text-[#737373]">
                  Suggested: {slugifyName(organizationName)}
                </p>
              )}
            </div>

            <div>
              <p className="font-body mb-2 text-xs font-bold tracking-[0.25em] text-neutral-500 uppercase">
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
            <legend className="font-body mb-2 text-xs font-bold tracking-[0.25em] text-neutral-500 uppercase">
              Section 2 — Root HR Admin Account
            </legend>

            <div>
              <label
                htmlFor="adminName"
                className="font-body mb-2 block text-xs font-bold tracking-[0.25em] text-neutral-500 uppercase"
              >
                HR Administrator Name
              </label>
              <input
                id="adminName"
                {...register("adminName")}
                disabled={isSubmitting}
                className={fieldClassName}
                placeholder="Jane Smith"
              />
              {errors.adminName && (
                <p className="font-body mt-1.5 text-xs text-red-600">
                  {errors.adminName.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="adminEmail"
                className="font-body mb-2 block text-xs font-bold tracking-[0.25em] text-neutral-500 uppercase"
              >
                HR Administrator Business Email
              </label>
              <input
                id="adminEmail"
                type="email"
                {...register("adminEmail")}
                disabled={isSubmitting}
                className={fieldClassName}
                placeholder="admin@acme.com"
              />
              {errors.adminEmail && (
                <p className="font-body mt-1.5 text-xs text-red-600">
                  {errors.adminEmail.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="adminPassword"
                className="font-body mb-2 block text-xs font-bold tracking-[0.25em] text-neutral-500 uppercase"
              >
                Temporary System Secure Password
              </label>
              <div className="relative">
                <input
                  id="adminPassword"
                  type={showPassword ? "text" : "password"}
                  {...register("adminPassword")}
                  disabled={isSubmitting}
                  className={cn(fieldClassName, "pr-12")}
                  placeholder="Minimum 8 characters"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  disabled={isSubmitting}
                  className="absolute top-1/2 right-4 -translate-y-1/2 text-[#737373] hover:text-[#0a0a0a]"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <EyeOff size={18} strokeWidth={1.75} />
                  ) : (
                    <Eye size={18} strokeWidth={1.75} />
                  )}
                </button>
              </div>
              {errors.adminPassword && (
                <p className="font-body mt-1.5 text-xs text-red-600">
                  {errors.adminPassword.message}
                </p>
              )}
            </div>
          </fieldset>

          <button
            type="submit"
            disabled={isSubmitting}
            className="font-body flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#0a0a0a] text-sm font-semibold tracking-wider text-[#fafaf8] uppercase transition-all duration-200 ease-linear hover:opacity-90 disabled:pointer-events-none disabled:opacity-60"
          >
            {isSubmitting ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                Committing Tenant…
              </>
            ) : (
              "Commit Provisioning Transaction"
            )}
          </button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
