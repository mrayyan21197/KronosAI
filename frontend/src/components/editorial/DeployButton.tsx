"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { editorialEase } from "@/components/marketing/motion-config";

export type DeployButtonState = "default" | "loading" | "success";

type DeployButtonProps = {
  state?: DeployButtonState;
  disabled?: boolean;
  type?: "button" | "submit";
  onClick?: () => void;
  className?: string;
  defaultLabel?: string;
  loadingLabel?: string;
  successLabel?: string;
};

export function DeployButton({
  state = "default",
  disabled = false,
  type = "button",
  onClick,
  className,
  defaultLabel = "PROVISION_TENANT",
  loadingLabel = "CONFIGURING_WORKSPACE...",
  successLabel = "SUCCESSFUL_PROVISION",
}: DeployButtonProps) {
  const isLoading = state === "loading";
  const isSuccess = state === "success";

  return (
    <motion.button
      type={type}
      disabled={disabled || isLoading}
      onClick={onClick}
      whileTap={{ scale: 0.98 }}
      transition={{ duration: 0.3, ease: editorialEase }}
      className={cn(
        "font-body flex w-full items-center justify-center gap-2 rounded-full px-5 py-5 text-xs font-bold tracking-[0.15em] uppercase transition-colors duration-300 disabled:pointer-events-none",
        isSuccess
          ? "bg-[#047857] text-[#fafaf8]"
          : "bg-[#0a0a0a] text-[#fafaf8]",
        className,
      )}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={state}
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.96 }}
          transition={{ duration: 0.3, ease: editorialEase }}
          className="flex items-center gap-2"
        >
          {isLoading && <Loader2 size={16} className="animate-spin" />}
          {isSuccess && <Check size={16} strokeWidth={2.5} />}
          {isLoading ? loadingLabel : isSuccess ? successLabel : defaultLabel}
        </motion.span>
      </AnimatePresence>
    </motion.button>
  );
}
