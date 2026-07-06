"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useAuthStore } from "@/store/auth.store";
import { cn } from "@/lib/utils";

const inputClassName =
  "font-body h-12 w-full rounded-xl border border-[#e5e5e0] bg-white px-4 text-sm text-[#0a0a0a] outline-none transition-all placeholder:text-[#737373] focus:border-transparent focus:ring-2 focus:ring-[#0a0a0a] focus:ring-offset-0 disabled:cursor-not-allowed disabled:opacity-50";

export function LoginForm() {
  const router = useRouter();
  const login = useAuthStore((state) => state.login);
  const isLoading = useAuthStore((state) => state.isLoading);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();

    try {
      await login(email, password);
      const role = useAuthStore.getState().user?.role;
      router.push(role === "super_admin" ? "/admin/dashboard" : "/dashboard");
    } catch {
      toast.error("Invalid credentials");
    }
  }

  return (
    <div className="flex flex-1 items-center justify-center bg-white px-8 md:px-16">
      <div className="w-full max-w-md">
        <header className="mb-10">
          <h1 className="font-heading text-4xl font-extrabold tracking-tight text-[#0a0a0a]">
            Initialize Session
          </h1>
          <p className="font-body mt-2 text-sm text-[#737373]">
            Enter enterprise account credentials to access your
            organization&apos;s recruitment orchestration pipeline.
          </p>
        </header>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label
              htmlFor="email"
              className="font-body mb-2 block text-xs font-semibold tracking-wider text-[#737373] uppercase"
            >
              Email Address
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              disabled={isLoading}
              placeholder="you@organization.com"
              className={inputClassName}
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="font-body mb-2 block text-xs font-semibold tracking-wider text-[#737373] uppercase"
            >
              Security Password
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                disabled={isLoading}
                placeholder="••••••••"
                className={cn(inputClassName, "pr-12")}
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                disabled={isLoading}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute top-1/2 right-4 -translate-y-1/2 text-[#737373] transition-colors hover:text-[#0a0a0a] disabled:opacity-50"
              >
                {showPassword ? (
                  <EyeOff size={18} strokeWidth={1.75} />
                ) : (
                  <Eye size={18} strokeWidth={1.75} />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="font-body flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#0a0a0a] text-sm font-semibold tracking-wider text-[#fafaf8] uppercase transition-all duration-200 hover:-translate-y-0.5 hover:opacity-90 disabled:pointer-events-none disabled:opacity-60"
          >
            {isLoading ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                Authenticating
              </>
            ) : (
              "Sign In"
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
