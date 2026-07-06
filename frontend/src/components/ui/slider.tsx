"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

type SliderProps = {
  value: number;
  onValueChange: (value: number) => void;
  onValueCommit?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  className?: string;
  readoutLabel?: (value: number) => string;
};

function Slider({
  value,
  onValueChange,
  onValueCommit,
  min = 0,
  max = 100,
  step = 1,
  disabled = false,
  className,
  readoutLabel = (v) => `${v}% MATCH MINIMUM`,
}: SliderProps) {
  const percentage = ((value - min) / (max - min)) * 100;

  return (
    <div className={cn("relative pt-14", className)}>
      <div
        className="glass shadow-floating pointer-events-none absolute top-0 -translate-x-1/2 rounded-2xl px-4 py-2 transition-[left] duration-75"
        style={{ left: `${percentage}%` }}
      >
        <p className="font-heading text-xl leading-none font-extrabold tracking-tighter whitespace-nowrap text-[#0a0a0a] md:text-2xl">
          {readoutLabel(value)}
        </p>
      </div>

      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(event) => onValueChange(Number(event.target.value))}
        onMouseUp={(event) =>
          onValueCommit?.(Number(event.currentTarget.value))
        }
        onTouchEnd={(event) =>
          onValueCommit?.(Number(event.currentTarget.value))
        }
        className="h-2 w-full cursor-pointer appearance-none rounded-full bg-[#e5e5e0] disabled:cursor-not-allowed disabled:opacity-50 [&::-moz-range-thumb]:size-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-[#0a0a0a] [&::-webkit-slider-thumb]:size-5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[#0a0a0a]"
        style={{
          background: `linear-gradient(to right, #0a0a0a 0%, #0a0a0a ${percentage}%, #e5e5e0 ${percentage}%, #e5e5e0 100%)`,
        }}
      />
    </div>
  );
}

export { Slider };
