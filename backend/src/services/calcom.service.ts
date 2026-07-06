import { env } from '../config/env';

const CAL_API_VERSION = '2024-08-13';
const SLOT_DURATION_MS = 60 * 60 * 1000;

type ScheduleSlot = {
  start: string;
  end: string;
};

type CalComEventType = {
  id: number;
  title?: string;
  slug?: string;
  length?: number;
};

type CalComBookingResult = {
  uid: string;
  id?: number;
};

let cachedEventTypeId: number | null | undefined;

export function isCalComConfigured(): boolean {
  const key = env.CAL_COM_API_KEY;
  return (
    key !== undefined &&
    key.length > 0 &&
    key !== 'cal_your_api_key_here'
  );
}

function hasExplicitEventTypeConfig(): boolean {
  return (
    env.CAL_COM_EVENT_TYPE_ID !== undefined &&
    env.CAL_COM_EVENT_TYPE_ID.trim().length > 0
  );
}

async function calComRequest<T>(
  path: string,
  init?: RequestInit,
): Promise<T | null> {
  if (!isCalComConfigured()) {
    return null;
  }

  const response = await fetch(`https://api.cal.com/v2${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${env.CAL_COM_API_KEY}`,
      'cal-api-version': CAL_API_VERSION,
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    const body = await response.text();
    console.warn(
      `[calcom] ${init?.method ?? 'GET'} ${path} failed (${response.status}): ${body.slice(0, 300)}`,
    );
    return null;
  }

  return (await response.json()) as T;
}

function extractEventTypes(payload: unknown): CalComEventType[] {
  if (payload === null || typeof payload !== 'object') {
    return [];
  }

  const record = payload as Record<string, unknown>;

  if (Array.isArray(record.data)) {
    return record.data as CalComEventType[];
  }

  if (Array.isArray(record.event_types)) {
    return record.event_types as CalComEventType[];
  }

  if (
    record.data !== null &&
    typeof record.data === 'object' &&
    Array.isArray((record.data as Record<string, unknown>).eventTypes)
  ) {
    return (record.data as { eventTypes: CalComEventType[] }).eventTypes;
  }

  return [];
}

export async function resolveCalComEventTypeId(): Promise<number | null> {
  if (!isCalComConfigured()) {
    return null;
  }

  if (hasExplicitEventTypeConfig()) {
    const parsed = Number(env.CAL_COM_EVENT_TYPE_ID);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  }

  if (cachedEventTypeId !== undefined) {
    return cachedEventTypeId;
  }

  const payload = await calComRequest<unknown>('/event-types');
  const eventTypes = extractEventTypes(payload);
  const first = eventTypes[0];

  if (first?.id !== undefined) {
    cachedEventTypeId = first.id;
    console.log(
      `[calcom] Auto-selected event type ${first.id}${first.title !== undefined ? ` (${first.title})` : ''}`,
    );
    return first.id;
  }

  cachedEventTypeId = null;
  console.warn(
    '[calcom] No event types found — set CAL_COM_EVENT_TYPE_ID in .env (Cal.com → Event Types → copy ID from URL)',
  );
  return null;
}

export async function getCalComSlots(
  eventTypeId: number,
): Promise<ScheduleSlot[] | null> {
  const start = new Date().toISOString();
  const endDate = new Date();
  endDate.setDate(endDate.getDate() + 7);

  const url = new URL('https://api.cal.com/v2/slots');
  url.searchParams.set('start', start);
  url.searchParams.set('end', endDate.toISOString());
  url.searchParams.set('eventTypeId', String(eventTypeId));

  const payload = await calComRequest<{
    data?: Record<string, Array<{ start: string }>>;
  }>(url.pathname + url.search);

  if (payload === null) {
    return null;
  }

  const slots: ScheduleSlot[] = [];

  for (const daySlots of Object.values(payload.data ?? {})) {
    for (const slot of daySlots) {
      const startDate = new Date(slot.start);
      const endDateForSlot = new Date(startDate.getTime() + SLOT_DURATION_MS);
      slots.push({
        start: startDate.toISOString(),
        end: endDateForSlot.toISOString(),
      });

      if (slots.length >= 8) {
        return slots;
      }
    }
  }

  return slots.length > 0 ? slots : null;
}

export async function createCalComBooking(params: {
  eventTypeId: number;
  start: Date;
  candidateName: string;
  candidateEmail: string;
  interviewerEmail: string;
  jobTitle: string;
  meetingUrl: string;
}): Promise<CalComBookingResult | null> {
  const shared = {
    eventTypeId: params.eventTypeId,
    start: params.start.toISOString(),
    attendee: {
      name: params.candidateName,
      email: params.candidateEmail,
      timeZone: 'UTC',
      language: 'en',
    },
    guests: [params.interviewerEmail],
    bookingFieldsResponses: {
      title: `Technical Interview — ${params.jobTitle}`,
    },
    metadata: {
      source: 'kronos-hr',
      jobTitle: params.jobTitle,
    },
  };

  const attempts: Array<Record<string, unknown>> = [
    {
      ...shared,
      location: { type: 'link', link: params.meetingUrl },
    },
    {
      ...shared,
      location: { type: 'link', url: params.meetingUrl },
    },
    {
      ...shared,
      meetingUrl: params.meetingUrl,
    },
  ];

  for (const body of attempts) {
    const payload = await calComRequest<{
      data?: {
        id?: number;
        uid?: string;
      };
    }>('/bookings', {
      method: 'POST',
      body: JSON.stringify(body),
    });

    const uid = payload?.data?.uid;

    if (uid !== undefined && uid.length > 0) {
      console.log(`[calcom] Created booking ${uid} for ${params.candidateEmail}`);

      const result: CalComBookingResult = { uid };
      const bookingId = payload?.data?.id;

      if (bookingId !== undefined) {
        result.id = bookingId;
      }

      return result;
    }
  }

  console.warn('[calcom] Unable to create booking after all payload variants');
  return null;
}
