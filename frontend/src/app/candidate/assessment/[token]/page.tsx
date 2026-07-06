'use client';

import { useParams } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { api } from '@/lib/api';

type Question = {
  id: string;
  text: string;
  type: 'text' | 'code';
};

const TEST_DURATION_MS = 45 * 60 * 1000;
const MAX_FOCUS_LOSSES = 3;

function buildSecurityFlags(
  focusLossCount: number,
  extra: string[] = [],
): string[] {
  const flags = new Set(extra);

  if (focusLossCount > MAX_FOCUS_LOSSES) {
    flags.add('focus_loss');
  }

  return [...flags];
}

export default function CandidateAssessmentPage() {
  const params = useParams<{ token: string }>();
  const token = params.token;

  const [jobTitle, setJobTitle] = useState('');
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [remainingMs, setRemainingMs] = useState(TEST_DURATION_MS);
  const focusLossCountRef = useRef(0);
  const [focusLossCount, setFocusLossCount] = useState(0);
  const warnedFocusRef = useRef(false);
  const autoSubmittedRef = useRef(false);
  const questionsRef = useRef<Question[]>([]);
  const answersRef = useRef<Record<string, string>>({});

  useEffect(() => {
    questionsRef.current = questions;
  }, [questions]);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  const submitAssessment = useCallback(
    async (extraFlags: string[] = []) => {
      if (autoSubmittedRef.current || submitting || submitted) {
        return;
      }

      autoSubmittedRef.current = true;
      setSubmitting(true);

      const toastId = toast.loading('Submitting your assessment…');

      try {
        const securityFlags = buildSecurityFlags(
          focusLossCountRef.current,
          extraFlags,
        );

        await api.post(`/api/assessments/${token}/submit`, {
          answers: questionsRef.current.map((question) => ({
            questionId: question.id,
            text: answersRef.current[question.id] ?? '',
          })),
          securityFlags,
        });

        toast.success('Assessment submitted successfully', { id: toastId });
        setSubmitted(true);
      } catch {
        toast.error('Submission failed. Please try again.', { id: toastId });
        autoSubmittedRef.current = false;
      } finally {
        setSubmitting(false);
      }
    },
    [submitting, submitted, token],
  );

  useEffect(() => {
    async function loadAssessment() {
      setLoading(true);
      setLoadError(false);

      try {
        const { data } = await api.get<{
          success: boolean;
          jobTitle: string;
          questions: Question[];
        }>(`/api/assessments/${token}`);

        setJobTitle(data.jobTitle);
        setQuestions(data.questions);
      } catch {
        setLoadError(true);
        toast.error('Invalid or expired assessment link');
      } finally {
        setLoading(false);
      }
    }

    void loadAssessment();
  }, [token]);

  useEffect(() => {
    if (loading || loadError || submitted) {
      return;
    }

    const startedAt = Date.now();

    const timer = window.setInterval(() => {
      const elapsed = Date.now() - startedAt;
      const remaining = TEST_DURATION_MS - elapsed;
      setRemainingMs(Math.max(0, remaining));

      if (remaining <= 0) {
        void submitAssessment(['time_expired']);
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, [loadError, loading, submitAssessment, submitted]);

  useEffect(() => {
    if (loading || loadError || submitted) {
      return;
    }

    function registerFocusLoss() {
      focusLossCountRef.current += 1;
      const next = focusLossCountRef.current;
      setFocusLossCount(next);

      if (next > MAX_FOCUS_LOSSES && !warnedFocusRef.current) {
        warnedFocusRef.current = true;
        toast.warning(
          'You have left this tab multiple times. A focus_loss flag will be recorded.',
        );
      }
    }

    function handleVisibility() {
      if (document.hidden) {
        registerFocusLoss();
      }
    }

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('blur', registerFocusLoss);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('blur', registerFocusLoss);
    };
  }, [loadError, loading, submitted]);

  const minutes = Math.floor(remainingMs / 60000);
  const seconds = Math.floor((remainingMs % 60000) / 1000);
  const timerUrgent = remainingMs < 5 * 60 * 1000;

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4 py-12">
        <div className="mx-auto w-full max-w-3xl space-y-4">
          <Skeleton className="h-10 w-64 bg-slate-800" />
          <Skeleton className="h-48 w-full bg-slate-800" />
          <Skeleton className="h-48 w-full bg-slate-800" />
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <Card className="max-w-md border-slate-800 bg-slate-900">
          <CardHeader>
            <CardTitle>Assessment unavailable</CardTitle>
          </CardHeader>
          <CardContent className="text-slate-400">
            This link is invalid, expired, or has already been used. Please
            contact your recruiter if you believe this is an error.
          </CardContent>
        </Card>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <Card className="max-w-lg border-emerald-900/50 bg-slate-900">
          <CardHeader>
            <CardTitle className="text-emerald-400">Thank you!</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-slate-300">
            <p>Your responses have been submitted successfully.</p>
            <p className="text-sm text-slate-500">
              Our team will review your assessment and follow up by email.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="px-4 py-8">
      <div className="mx-auto max-w-3xl space-y-6">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-medium uppercase tracking-widest text-violet-400">
              Secure Assessment Portal
            </p>
            <h1 className="text-2xl font-semibold tracking-tight">
              Technical Assessment
            </h1>
            <p className="text-slate-400">{jobTitle}</p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <Badge
              variant="outline"
              className={
                timerUrgent
                  ? 'border-red-500/50 font-mono text-red-400'
                  : 'border-slate-700 font-mono text-slate-200'
              }
            >
              {minutes.toString().padStart(2, '0')}:
              {seconds.toString().padStart(2, '0')}
            </Badge>
            {focusLossCount > 0 && (
              <p className="text-xs text-amber-500">
                Tab switches: {focusLossCount}
              </p>
            )}
          </div>
        </header>

        <Card className="border-slate-800 bg-slate-900/60">
          <CardContent className="pt-6 text-sm text-slate-400">
            Answer all questions in your own words. Copy/paste is disabled. You
            have 45 minutes. Leaving this tab repeatedly may be flagged.
          </CardContent>
        </Card>

        {questions.map((question, index) => (
          <Card key={question.id} className="border-slate-800 bg-slate-900">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-violet-600/20 text-sm text-violet-300">
                  {index + 1}
                </span>
                <span>
                  {question.type === 'code' ? 'Coding Scenario' : 'Conceptual'}
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="leading-relaxed text-slate-200">{question.text}</p>
              <Textarea
                value={answers[question.id] ?? ''}
                onChange={(event) =>
                  setAnswers((prev) => ({
                    ...prev,
                    [question.id]: event.target.value,
                  }))
                }
                onPaste={(event) => event.preventDefault()}
                onCopy={(event) => event.preventDefault()}
                onCut={(event) => event.preventDefault()}
                className="min-h-36 border-slate-700 bg-slate-950 font-mono text-sm text-slate-100 caret-violet-300 placeholder:text-slate-500"
                placeholder={
                  question.type === 'code'
                    ? 'Write your solution or pseudocode here…'
                    : 'Type your answer here…'
                }
                disabled={submitting}
              />
            </CardContent>
          </Card>
        ))}

        <Button
          className="w-full bg-violet-600 hover:bg-violet-500"
          size="lg"
          disabled={submitting || questions.length === 0}
          onClick={() => void submitAssessment()}
        >
          {submitting ? 'Submitting…' : 'Submit Assessment'}
        </Button>
      </div>
    </div>
  );
}
