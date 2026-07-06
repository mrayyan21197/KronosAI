'use client';

import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/lib/api';

type Slot = { start: string; end: string };

type ScheduleResponse = {
  success: boolean;
  candidateName: string;
  jobTitle: string;
  slots: Slot[];
  alreadyBooked?: boolean;
  interviewTime?: string;
  meetingLink?: string;
};

function formatLocalRange(start: string, end: string): string {
  const startDate = new Date(start);
  const endDate = new Date(end);

  const datePart = startDate.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const startTime = startDate.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });

  const endTime = endDate.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });

  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;

  return `${datePart} · ${startTime} – ${endTime} (${tz})`;
}

export default function CandidateSchedulePage() {
  const params = useParams<{ token: string }>();
  const token = params.token;

  const [candidateName, setCandidateName] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [slots, setSlots] = useState<Slot[]>([]);
  const [booked, setBooked] = useState<{
    meetingLink?: string;
    interviewTime?: string;
    googleCalendarUrl?: string;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [bookingSlot, setBookingSlot] = useState<string | null>(null);

  useEffect(() => {
    async function loadSlots() {
      setLoading(true);
      setLoadError(false);

      try {
        const { data } = await api.get<ScheduleResponse>(
          `/api/schedule/${token}/slots`,
        );

        setCandidateName(data.candidateName);
        setJobTitle(data.jobTitle);

        if (data.alreadyBooked && data.interviewTime) {
          setBooked({
            meetingLink: data.meetingLink,
            interviewTime: data.interviewTime,
          });
          return;
        }

        setSlots(data.slots);
      } catch {
        setLoadError(true);
        toast.error('Invalid or expired scheduling link');
      } finally {
        setLoading(false);
      }
    }

    void loadSlots();
  }, [token]);

  async function bookSlot(start: string) {
    setBookingSlot(start);

    try {
      const { data } = await api.post<{
        success: boolean;
        message: string;
        meetingLink?: string;
        interviewTime?: string;
        googleCalendarUrl?: string;
      }>(`/api/schedule/${token}/book`, { selectedTime: start });

      setBooked({
        meetingLink: data.meetingLink,
        interviewTime: data.interviewTime,
        googleCalendarUrl: data.googleCalendarUrl,
      });
      toast.success(data.message ?? 'Interview booked successfully');
    } catch {
      toast.error('That slot was just taken — please choose another time');
    } finally {
      setBookingSlot(null);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4 py-12">
        <div className="mx-auto w-full max-w-lg space-y-4">
          <Skeleton className="h-10 w-48 bg-slate-800" />
          <Skeleton className="h-24 w-full bg-slate-800" />
          <Skeleton className="h-16 w-full bg-slate-800" />
          <Skeleton className="h-16 w-full bg-slate-800" />
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <Card className="max-w-md border-slate-800 bg-slate-900">
          <CardHeader>
            <CardTitle>Scheduling unavailable</CardTitle>
          </CardHeader>
          <CardContent className="text-slate-400">
            This scheduling link is invalid or has expired. Please contact your
            recruiter for assistance.
          </CardContent>
        </Card>
      </div>
    );
  }

  if (booked !== null) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4 py-8">
        <Card className="w-full max-w-lg border-emerald-900/40 bg-slate-900">
          <CardHeader>
            <CardTitle className="text-emerald-400">Interview Confirmed</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-slate-300">
            <p>
              {booked.interviewTime
                ? formatLocalRange(
                    booked.interviewTime,
                    new Date(
                      new Date(booked.interviewTime).getTime() + 60 * 60 * 1000,
                    ).toISOString(),
                  )
                : 'Your interview time has been reserved.'}
            </p>
            {booked.meetingLink && (
              <>
                <a
                  href={booked.meetingLink}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex w-full items-center justify-center rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-600"
                >
                  Join Video Meeting
                </a>
                <p className="text-xs text-slate-500">
                  You may wait in a lobby until the interviewer admits you to
                  the call.
                </p>
              </>
            )}
            {booked.googleCalendarUrl && (
              <a
                href={booked.googleCalendarUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex w-full items-center justify-center rounded-lg border border-emerald-800 bg-transparent px-4 py-2.5 text-sm font-medium text-emerald-300 hover:bg-emerald-950"
              >
                Add to Google Calendar
              </a>
            )}
            <p className="text-xs text-slate-500">
              A confirmation email with a calendar invite (.ics) has been sent.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen px-4 py-8">
      <div className="mx-auto max-w-lg space-y-6">
        <header className="space-y-2">
          <p className="text-xs font-medium uppercase tracking-widest text-teal-400">
            Interview Scheduling
          </p>
          <h1 className="text-2xl font-semibold tracking-tight">
            Pick a time slot
          </h1>
          <p className="text-slate-400">
            Hi <span className="text-slate-200">{candidateName}</span>, choose a
            time for your <span className="text-slate-200">{jobTitle}</span>{' '}
            technical interview.
          </p>
          <Badge variant="outline" className="border-slate-700 text-slate-400">
            Times shown in your local timezone
          </Badge>
        </header>

        <div className="grid gap-3">
          {slots.map((slot) => (
            <Button
              key={slot.start}
              variant="outline"
              className="h-auto flex-col items-start gap-1 border-slate-700 bg-slate-900/60 py-4 text-left hover:border-teal-600/50 hover:bg-slate-900"
              disabled={bookingSlot !== null}
              onClick={() => void bookSlot(slot.start)}
            >
              <span className="font-medium text-slate-100">
                {formatLocalRange(slot.start, slot.end)}
              </span>
              <span className="text-xs text-slate-500">
                {bookingSlot === slot.start ? 'Booking…' : '1 hour · Video call'}
              </span>
            </Button>
          ))}

          {slots.length === 0 && (
            <Card className="border-slate-800 bg-slate-900/60">
              <CardContent className="pt-6 text-slate-400">
                No available slots right now. Please check back later or contact
                your recruiter.
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
