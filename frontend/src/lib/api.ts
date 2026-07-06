import axios, { isAxiosError } from "axios";
import { toast } from "sonner";
import type { AuthSessionResponse } from "@/types/auth";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

function resolveBaseUrl(): string {
  if (typeof window === "undefined") {
    return API_URL;
  }

  return "";
}

export const api = axios.create({
  baseURL: resolveBaseUrl(),
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

function isAuthRequest(url: string | undefined): boolean {
  if (url === undefined) {
    return false;
  }

  return (
    url.includes("/api/auth/login") ||
    url.includes("/api/auth/signup") ||
    url.includes("/api/auth/me")
  );
}

let handlingUnauthorized = false;

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (
      isAxiosError(error) &&
      error.response?.status === 401 &&
      !isAuthRequest(error.config?.url)
    ) {
      if (typeof window !== "undefined" && !handlingUnauthorized) {
        handlingUnauthorized = true;

        void import("@/store/auth.store").then(({ useAuthStore }) => {
          useAuthStore.getState().clearSession();

          if (!window.location.pathname.startsWith("/login")) {
            toast.warning("Session expired. Please sign in again.");
            window.location.href = "/login";
          }

          handlingUnauthorized = false;
        });
      }
    }

    return Promise.reject(error);
  },
);

export type { User, Organization } from "@/types/auth";

export type Job = {
  _id: string;
  title: string;
  description: string;
  requirements: string;
  status: "open" | "closed";
  expiresAt: string;
  assignedInterviewerEmail: string;
};

export type AssessmentQuestion = {
  id: string;
  text: string;
  type: "text" | "code";
};

export type AssessmentAnswer = {
  questionId: string;
  text: string;
};

export type CandidateAssessment = {
  _id?: string;
  aiScore?: number;
  aiFeedback?: string;
  securityFlags?: string[];
  questions?: AssessmentQuestion[];
  answers?: AssessmentAnswer[];
  completedAt?: string;
};

export type Candidate = {
  _id: string;
  name: string;
  email: string;
  status: string;
  matchScore?: number;
  aiSummary?: string;
  rawResumeText?: string | null;
  jobId?: string;
  assessment?: CandidateAssessment | null;
  interviewTime?: string;
  meetingLink?: string;
  interviewerMeetingLink?: string;
  createdAt?: string;
  updatedAt?: string;
};

export type DashboardStats = {
  totalApplications: number;
  activeJobPositions: number;
  averageMatchScore: number;
  completedAssessments: number;
};

/** @deprecated Use DashboardStats from GET /api/candidates/dashboard */
export type DashboardMetrics = {
  totalApplications: number;
  activePositions: number;
  averageCandidateScore: number;
  completedAssessments: number;
};

export async function fetchSession(): Promise<AuthSessionResponse> {
  const { data } = await api.get<AuthSessionResponse>("/api/auth/me");
  return data;
}
