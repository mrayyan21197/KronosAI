"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth.store";
import type { AdminTenant } from "@/types/admin";
import {
  createHrUserSchema,
  defaultCreateHrUserValues,
  type CreateHrUserFormValues,
} from "./create-hr-user-schema";
import { FloatingLabelInput } from "./FloatingLabelInput";

type CreateHrUserDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: () => void;
  preselectedOrganizationId?: string;
  onNeedCompany?: () => void;
};

export function CreateHrUserDialog({
  open,
  onOpenChange,
  onCreated,
  preselectedOrganizationId,
  onNeedCompany,
}: CreateHrUserDialogProps) {
  const sessionOrganization = useAuthStore((state) => state.organization);
  const [showPassword, setShowPassword] = useState(false);
  const [tenants, setTenants] = useState<AdminTenant[]>([]);
  const [loadingTenants, setLoadingTenants] = useState(false);

  const organizationOptions: AdminTenant[] = useMemo(() => {
    if (sessionOrganization === null) {
      return tenants;
    }

    const exists = tenants.some((t) => t._id === sessionOrganization._id);

    if (exists) {
      return tenants;
    }

    return [
      {
        _id: sessionOrganization._id,
        name: sessionOrganization.name,
        slug: sessionOrganization.slug,
        createdAt: sessionOrganization.createdAt ?? new Date().toISOString(),
        scoringThreshold: sessionOrganization.scoringThreshold,
        piiScrubbingEnabled: sessionOrganization.piiScrubbingEnabled,
        rootHrEmail: "—",
        rootHrName: "—",
        activeVacancies: 0,
      },
      ...tenants,
    ];
  }, [sessionOrganization, tenants]);

  const singleOrganization = organizationOptions.length === 1;

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<CreateHrUserFormValues>({
    resolver: zodResolver(createHrUserSchema),
    defaultValues: defaultCreateHrUserValues,
  });

  const nameReg = register("name");
  const emailReg = register("email");
  const passwordReg = register("password");

  useEffect(() => {
    if (!open) {
      return;
    }

    let cancelled = false;

    async function loadTenants() {
      setLoadingTenants(true);

      try {
        const { data } = await api.get<{ tenants: AdminTenant[] }>(
          "/api/admin/tenants",
        );

        if (!cancelled) {
          setTenants(data.tenants);
        }
      } catch {
        if (!cancelled) {
          toast.error("Failed to load organizations");
        }
      } finally {
        if (!cancelled) {
          setLoadingTenants(false);
        }
      }
    }

    void loadTenants();

    return () => {
      cancelled = true;
    };
  }, [open]);

  useEffect(() => {
    if (!open) {
      return;
    }

    if (preselectedOrganizationId !== undefined) {
      setValue("organizationId", preselectedOrganizationId, {
        shouldValidate: true,
      });
      return;
    }

    if (organizationOptions.length === 1) {
      setValue("organizationId", organizationOptions[0]._id, {
        shouldValidate: true,
      });
    }
  }, [open, preselectedOrganizationId, setValue, organizationOptions]);

  async function onSubmit(values: CreateHrUserFormValues) {
    try {
      await api.post("/api/admin/users", values);
      toast.success(`HR account created for ${values.email}`);
      reset(defaultCreateHrUserValues);
      onOpenChange(false);
      onCreated();
    } catch {
      toast.error("Failed to create HR account");
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!isSubmitting) {
          onOpenChange(nextOpen);
          if (!nextOpen) {
            reset(defaultCreateHrUserValues);
          }
        }
      }}
    >
      <DialogContent
        showCloseButton={!isSubmitting}
        className="shadow-floating max-h-[90vh] overflow-y-auto rounded-[32px] border border-[#e5e5e0] bg-white p-8 sm:max-w-lg"
      >
        <DialogHeader>
          <DialogTitle className="font-heading text-2xl font-extrabold tracking-tight text-[#0a0a0a]">
            Create HR Account
          </DialogTitle>
          <DialogDescription className="font-body text-sm text-[#333333]">
            Add a new HR or manager login to an existing organization.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-5">
          {organizationOptions.length === 0 && !loadingTenants ? (
            <div className="rounded-[32px] border border-dashed border-[#e5e5e0] bg-[#fafaf8] p-6 text-center">
              <p className="font-body text-sm leading-relaxed text-[#737373]">
                You need at least one company before HR accounts can be created.
              </p>
              {onNeedCompany !== undefined && (
                <button
                  type="button"
                  onClick={() => {
                    onOpenChange(false);
                    onNeedCompany();
                  }}
                  className="font-body mt-4 inline-flex rounded-full bg-[#0a0a0a] px-6 py-2.5 text-xs font-bold tracking-[0.15em] text-[#fafaf8] uppercase"
                >
                  Deploy Tenant First
                </button>
              )}
            </div>
          ) : (
            <>
              <div>
                <p className="font-body mb-2 text-[10px] font-bold tracking-[0.25em] text-[#737373] uppercase">
                  Organization
                </p>
                {singleOrganization ? (
                  <div className="rounded-xl border border-[#e5e5e0] bg-[#fafaf8] px-4 py-3">
                    <p className="font-heading text-sm font-extrabold text-[#0a0a0a]">
                      {organizationOptions[0].name}
                    </p>
                    <p className="font-mono text-xs text-[#737373]">
                      {organizationOptions[0].slug}
                    </p>
                  </div>
                ) : (
                  <Controller
                    control={control}
                    name="organizationId"
                    render={({ field }) => (
                      <Select
                        value={field.value}
                        onValueChange={field.onChange}
                        disabled={isSubmitting || loadingTenants}
                      >
                        <SelectTrigger className="font-body h-14 w-full justify-between rounded-xl border-[#e5e5e0] bg-white">
                          <SelectValue
                            placeholder={
                              loadingTenants
                                ? "Loading organizations…"
                                : "Select organization"
                            }
                          />
                        </SelectTrigger>
                        <SelectContent>
                          {organizationOptions.map((tenant) => (
                            <SelectItem key={tenant._id} value={tenant._id}>
                              {tenant.name} ({tenant.slug})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                )}
                {errors.organizationId && (
                  <p className="font-body mt-1.5 text-xs text-red-600">
                    {errors.organizationId.message}
                  </p>
                )}
              </div>

              <FloatingLabelInput
                label="Full Name"
                disabled={isSubmitting}
                error={errors.name?.message}
                {...nameReg}
                onChange={(event) => {
                  void nameReg.onChange(event);
                }}
              />

              <FloatingLabelInput
                label="Business Email"
                type="email"
                disabled={isSubmitting}
                error={errors.email?.message}
                {...emailReg}
                onChange={(event) => {
                  void emailReg.onChange(event);
                }}
              />

              <div className="relative">
                <FloatingLabelInput
                  label="Temporary Password"
                  type={showPassword ? "text" : "password"}
                  disabled={isSubmitting}
                  error={errors.password?.message}
                  className="pr-12"
                  {...passwordReg}
                  onChange={(event) => {
                    void passwordReg.onChange(event);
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

              <div>
                <p className="font-body mb-2 text-[10px] font-bold tracking-[0.25em] text-[#737373] uppercase">
                  Account Role
                </p>
                <Controller
                  control={control}
                  name="role"
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      onValueChange={field.onChange}
                      disabled={isSubmitting}
                    >
                      <SelectTrigger className="font-body h-14 w-full justify-between rounded-xl border-[#e5e5e0] bg-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="hr">
                          HR — Pipeline & candidates
                        </SelectItem>
                        <SelectItem value="manager">
                          Manager — HR + org settings
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
                {errors.role && (
                  <p className="font-body mt-1.5 text-xs text-red-600">
                    {errors.role.message}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmitting || organizationOptions.length === 0}
                className={cn(
                  "font-body flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#0a0a0a] text-xs font-bold tracking-[0.15em] text-[#fafaf8] uppercase transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:opacity-90 disabled:pointer-events-none disabled:opacity-60",
                )}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    Creating Account…
                  </>
                ) : (
                  "Create HR Account"
                )}
              </button>
            </>
          )}
        </form>
      </DialogContent>
    </Dialog>
  );
}
