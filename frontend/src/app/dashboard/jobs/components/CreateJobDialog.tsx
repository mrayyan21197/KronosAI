"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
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
import { FloatingLabelInput } from "@/components/editorial/FloatingLabelInput";
import {
  createJobSchema,
  defaultCreateJobValues,
  DURATION_OPTIONS,
  type CreateJobFormValues,
} from "./create-job-schema";

type CreateJobDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: () => void;
};

const textareaClassName =
  "font-body min-h-28 w-full rounded-xl border border-[#e5e5e0] bg-white px-5 py-3 text-sm text-[#333333] outline-none transition-all placeholder:text-[#737373] focus:border-transparent focus:ring-2 focus:ring-[#0a0a0a] disabled:cursor-not-allowed disabled:opacity-50";

export function CreateJobDialog({
  open,
  onOpenChange,
  onCreated,
}: CreateJobDialogProps) {
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateJobFormValues>({
    resolver: zodResolver(createJobSchema),
    defaultValues: defaultCreateJobValues,
  });

  const titleReg = register("title");
  const requirementsReg = register("requirements");
  const descriptionReg = register("description");
  const interviewerReg = register("assignedInterviewerEmail");

  async function onSubmit(values: CreateJobFormValues) {
    try {
      await api.post("/api/jobs", values);
      toast.success("Position published successfully");
      reset(defaultCreateJobValues);
      onOpenChange(false);
      onCreated();
    } catch {
      toast.error("Failed to create position");
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!isSubmitting) {
          onOpenChange(nextOpen);
          if (!nextOpen) {
            reset(defaultCreateJobValues);
          }
        }
      }}
    >
      <DialogContent
        showCloseButton={!isSubmitting}
        className="shadow-floating max-h-[90vh] overflow-y-auto rounded-[32px] border border-[#e5e5e0] bg-white p-8 sm:max-w-xl"
      >
        <DialogHeader>
          <DialogTitle className="font-heading text-2xl font-extrabold tracking-tight text-[#0a0a0a]">
            Post New Position
          </DialogTitle>
          <DialogDescription className="font-body text-sm text-[#333333]">
            Define role requirements and interviewer routing for this opening.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-4 space-y-5">
          <FloatingLabelInput
            label="Job Title"
            disabled={isSubmitting}
            error={errors.title?.message}
            {...titleReg}
            onChange={(event) => {
              void titleReg.onChange(event);
            }}
          />

          <div>
            <label
              htmlFor="requirements"
              className="font-body mb-2 block text-[10px] font-bold tracking-[0.2em] text-[#737373] uppercase"
            >
              Full Requirements Spectrum
            </label>
            <textarea
              id="requirements"
              {...requirementsReg}
              disabled={isSubmitting}
              className={textareaClassName}
              placeholder="• 5+ years Node.js&#10;• BullMQ / Redis experience&#10;• ..."
            />
            {errors.requirements && (
              <p className="font-body mt-1.5 text-xs text-red-600">
                {errors.requirements.message}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="description"
              className="font-body mb-2 block text-[10px] font-bold tracking-[0.2em] text-[#737373] uppercase"
            >
              Comprehensive Description
            </label>
            <textarea
              id="description"
              {...descriptionReg}
              disabled={isSubmitting}
              className={textareaClassName}
              placeholder="Describe the corporate role objectives and team context..."
            />
            {errors.description && (
              <p className="font-body mt-1.5 text-xs text-red-600">
                {errors.description.message}
              </p>
            )}
          </div>

          <FloatingLabelInput
            label="Assigned Technical Interviewer Email"
            type="email"
            disabled={isSubmitting}
            error={errors.assignedInterviewerEmail?.message}
            {...interviewerReg}
            onChange={(event) => {
              void interviewerReg.onChange(event);
            }}
          />

          <div>
            <p className="font-body mb-2 text-[10px] font-bold tracking-[0.2em] text-[#737373] uppercase">
              Active Lifespan Duration
            </p>
            <Controller
              control={control}
              name="durationInDays"
              render={({ field }) => (
                <Select
                  value={String(field.value)}
                  onValueChange={(value) =>
                    field.onChange(
                      Number(value) as CreateJobFormValues["durationInDays"],
                    )
                  }
                  disabled={isSubmitting}
                >
                  <SelectTrigger className="font-body h-14 w-full justify-between rounded-xl border-[#e5e5e0] bg-white">
                    <SelectValue placeholder="Select duration" />
                  </SelectTrigger>
                  <SelectContent>
                    {DURATION_OPTIONS.map((days) => (
                      <SelectItem key={days} value={String(days)}>
                        {days} days
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {errors.durationInDays && (
              <p className="font-body mt-1.5 text-xs text-red-600">
                {errors.durationInDays.message}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="font-body flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#0a0a0a] text-xs font-bold tracking-[0.15em] text-[#fafaf8] uppercase transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:opacity-90 disabled:pointer-events-none disabled:opacity-60"
          >
            {isSubmitting ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                Publishing…
              </>
            ) : (
              "Publish Position"
            )}
          </button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
