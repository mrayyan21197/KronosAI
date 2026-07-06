"use client";

import { create } from "zustand";
import { toast } from "sonner";
import { api } from "@/lib/api";
import type {
  AuthSessionResponse,
  AuthStore,
  Organization,
  User,
} from "@/types/auth";

let sessionCheckPromise: Promise<void> | null = null;

export const useAuthStore = create<AuthStore>((set, get) => ({
  user: null,
  organization: null,
  isAuthenticated: false,
  isLoading: true,
  hasCheckedSession: false,

  setSession: (user, organization) => {
    set({
      user,
      organization,
      isAuthenticated: true,
      isLoading: false,
      hasCheckedSession: true,
    });
  },

  setOrganization: (organization) => {
    set({ organization });
  },

  clearSession: () => {
    set({
      user: null,
      organization: null,
      isAuthenticated: false,
      isLoading: false,
      hasCheckedSession: true,
    });
  },

  login: async (email, password) => {
    set({ isLoading: true });

    try {
      const { data } = await api.post<AuthSessionResponse>("/api/auth/login", {
        email,
        password,
      });

      set({
        user: data.user,
        organization: data.organization,
        isAuthenticated: true,
        isLoading: false,
        hasCheckedSession: true,
      });

      toast.success("Session initialized successfully.");
    } catch (error) {
      set({ isLoading: false, hasCheckedSession: true });
      throw error;
    }
  },

  logout: async () => {
    set({ isLoading: true });

    try {
      await api.post("/api/auth/logout");
      toast.success("Signed out successfully.");
    } catch {
      toast.warning("Session cleared locally.");
    } finally {
      set({
        user: null,
        organization: null,
        isAuthenticated: false,
        isLoading: false,
        hasCheckedSession: true,
      });

      if (typeof window !== "undefined") {
        window.location.href = "/login";
      }
    }
  },

  checkSession: async () => {
    if (sessionCheckPromise !== null) {
      return sessionCheckPromise;
    }

    sessionCheckPromise = (async () => {
      if (get().isAuthenticated && get().user !== null) {
        set({ hasCheckedSession: true, isLoading: false });
        return;
      }

      set({ isLoading: true });

      try {
        const { data } = await api.get<AuthSessionResponse>("/api/auth/me");

        set({
          user: data.user,
          organization: data.organization,
          isAuthenticated: true,
          isLoading: false,
          hasCheckedSession: true,
        });
      } catch {
        set({
          user: null,
          organization: null,
          isAuthenticated: false,
          isLoading: false,
          hasCheckedSession: true,
        });
      } finally {
        sessionCheckPromise = null;
      }
    })();

    return sessionCheckPromise;
  },
}));

export type { User, Organization };
