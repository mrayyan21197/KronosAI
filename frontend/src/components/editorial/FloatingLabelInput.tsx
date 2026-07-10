"use client";

import {
  forwardRef,
  useId,
  useState,
  type InputHTMLAttributes,
} from "react";
import { cn } from "@/lib/utils";

type FloatingLabelInputProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "placeholder"
> & {
  label: string;
  error?: string;
  containerClassName?: string;
};

export const FloatingLabelInput = forwardRef<
  HTMLInputElement,
  FloatingLabelInputProps
>(function FloatingLabelInput(
  {
    label,
    error,
    className,
    containerClassName,
    id,
    value,
    defaultValue,
    onFocus,
    onBlur,
    onChange,
    ...props
  },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const [focused, setFocused] = useState(false);
  const [uncontrolledValue, setUncontrolledValue] = useState(
    typeof defaultValue === "string" || typeof defaultValue === "number"
      ? String(defaultValue)
      : "",
  );

  const currentValue =
    value !== undefined ? String(value) : uncontrolledValue;

  const floated = focused || currentValue.length > 0;

  return (
    <div className={cn("relative", containerClassName)}>
      <input
        ref={ref}
        id={inputId}
        value={value}
        defaultValue={defaultValue}
        onChange={(event) => {
          if (value === undefined) {
            setUncontrolledValue(event.target.value);
          }
          onChange?.(event);
        }}
        onFocus={(event) => {
          setFocused(true);
          onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          onBlur?.(event);
        }}
        placeholder=" "
        className={cn(
          "font-body peer h-14 w-full rounded-xl border border-[#e5e5e0] bg-white px-5 pt-4 text-sm text-[#333333] outline-none transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] focus:border-transparent focus:ring-2 focus:ring-[#0a0a0a] disabled:cursor-not-allowed disabled:opacity-50",
          className,
        )}
        {...props}
      />
      <label
        htmlFor={inputId}
        className={cn(
          "font-body pointer-events-none absolute left-5 origin-left text-[#737373] transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)]",
          floated
            ? "top-[-0.6rem] scale-[0.65] bg-white px-1 font-bold tracking-[0.15em] text-[#0a0a0a] uppercase"
            : "top-[1.1rem] text-sm font-medium",
        )}
      >
        {label}
      </label>
      {error !== undefined && error.length > 0 && (
        <p className="font-body mt-1.5 text-xs text-red-600">{error}</p>
      )}
    </div>
  );
});
