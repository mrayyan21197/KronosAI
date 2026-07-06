"use client";

import { Toaster as Sonner, type ToasterProps } from "sonner";

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="light"
      position="top-right"
      richColors={false}
      closeButton
      className="toaster group font-body"
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            "glass shadow-floating flex w-full items-center gap-3 rounded-xl border border-white/40 bg-white px-4 py-3 text-sm font-semibold text-[#0a0a0a]",
          title: "font-body text-sm font-semibold text-[#0a0a0a]",
          description: "font-body text-sm text-[#737373]",
          closeButton:
            "absolute top-2 right-2 text-[#737373] hover:text-[#0a0a0a]",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
