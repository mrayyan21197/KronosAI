import Link from "next/link";
import { cn } from "@/lib/utils";

type PosterButtonProps = {
  href: string;
  variant?: "primary" | "secondary";
  className?: string;
  children: React.ReactNode;
};

export function PosterButton({
  href,
  variant = "primary",
  className,
  children,
}: PosterButtonProps) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-block rounded-none px-8 py-4 text-sm font-bold uppercase tracking-wider transition-colors duration-300",
        variant === "primary" &&
          "bg-kronos-cobalt text-kronos-cream hover:bg-kronos-black",
        variant === "secondary" &&
          "bg-kronos-black text-kronos-cream hover:bg-kronos-cobalt",
        className
      )}
    >
      {children}
    </Link>
  );
}
