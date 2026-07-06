import { Candidate } from '../models/Candidate.model';
import { Job } from '../models/Job.model';
import {
  createCalComBooking,
  getCalComSlots,
  isCalComConfigured,
  resolveCalComEventTypeId,
} from './calcom.service';
import { emailService } from './email.service';
import {
  buildGoogleCalendarUrl,
  buildInterviewCalendarEvent,
  buildInterviewIcs,
} from './ics.service';
import {
  buildCandidateMeetingUrl,
  buildInterviewerMeetingUrl,
  generateMeetingRoomName,
} from './meeting.service';

export type ScheduleSlot = {
  start: string;
  end: string;
};

const WORKDAY_START_HOUR = 9;
const WORKDAY_END_HOUR = 17;
const SLOT_DURATION_MS = 60 * 60 * 1000;

function addBusinessDays(start: Date, days: number): Date {
  const result = new Date(start);
  let added = 0;

  while (added < days) {
    result.setDate(result.getDate() + 1);
    const day = result.getDay();
    if (day !== 0 && day !== 6) {
      added += 1;
    }
  }

  return result;
}

function isWeekday(date: Date): boolean {
  const day = date.getDay();
  return day !== 0 && day !== 6;
}

async function getInterviewerJobIds(
  organizationId: string,
  interviewerEmail: string,
) {
  const jobs = await Job.find({
    organizationId,
    assignedInterviewerEmail: interviewerEmail.toLowerCase(),
  }).select('_id');

  return jobs.map((job) => job._id);
}

async function getBookedInterviewTimes(
  organizationId: string,
  interviewerEmail: string,
): Promise<Set<string>> {
  const jobIds = await getInterviewerJobIds(organizationId, interviewerEmail);

  if (jobIds.length === 0) {
    return new Set();
  }

  const bookedCandidates = await Candidate.find({
    organizationId,
    jobId: { $in: jobIds },
    interviewTime: { $exists: true, $ne: null },
    status: 'interview_scheduled',
  }).select('interviewTime');

  return new Set(
    bookedCandidates
      .map((candidate) => candidate.interviewTime?.toISOString())
      .filter((time): time is string => time !== undefined),
  );
}

async function fetchCalComSlots(): Promise<ScheduleSlot[] | null> {
  if (!isCalComConfigured()) {
    return null;
  }

  const eventTypeId = await resolveCalComEventTypeId();

  if (eventTypeId === null) {
    return null;
  }

  try {
    return await getCalComSlots(eventTypeId);
  } catch (error) {
    console.warn(
      '[calendar] Cal.com unavailable — using simulator:',
      error instanceof Error ? error.message : error,
    );
    return null;
  }
}

async function getSimulatedSlots(
  organizationId: string,
  interviewerEmail: string,
): Promise<ScheduleSlot[]> {
  console.log(
    `[calendar] Simulating availability for ${interviewerEmail} (org ${organizationId})`,
  );

  const bookedTimes = await getBookedInterviewTimes(
    organizationId,
    interviewerEmail,
  );
  const slots: ScheduleSlot[] = [];
  const cursor = new Date();
  cursor.setHours(WORKDAY_START_HOUR, 0, 0, 0);

  const horizon = addBusinessDays(new Date(), 5);
  const now = new Date();

  while (slots.length < 4 && cursor <= horizon) {
    if (isWeekday(cursor)) {
      for (
        let hour = WORKDAY_START_HOUR;
        hour < WORKDAY_END_HOUR && slots.length < 4;
        hour += 2
      ) {
        const start = new Date(cursor);
        start.setHours(hour, 0, 0, 0);
        const end = new Date(start.getTime() + SLOT_DURATION_MS);

        if (start <= now) {
          continue;
        }

        const iso = start.toISOString();
        if (!bookedTimes.has(iso)) {
          slots.push({ start: iso, end: end.toISOString() });
        }
      }
    }

    cursor.setDate(cursor.getDate() + 1);
    cursor.setHours(WORKDAY_START_HOUR, 0, 0, 0);
  }

  console.log(`[calendar] Simulator produced ${slots.length} slot(s)`);
  return slots;
}

export async function getAvailableSlots(
  organizationId: string,
  interviewerEmail: string,
): Promise<ScheduleSlot[]> {
  const normalizedEmail = interviewerEmail.toLowerCase();
  const calSlots = await fetchCalComSlots();

  if (calSlots !== null && calSlots.length > 0) {
    const booked = await getBookedInterviewTimes(organizationId, normalizedEmail);
    return calSlots.filter((slot) => !booked.has(slot.start)).slice(0, 4);
  }

  return getSimulatedSlots(organizationId, normalizedEmail);
}

async function assertSlotStillAvailable(
  organizationId: string,
  interviewerEmail: string,
  selectedTime: Date,
  candidateId: string,
): Promise<void> {
  const iso = selectedTime.toISOString();
  const jobIds = await getInterviewerJobIds(organizationId, interviewerEmail);

  const interviewerConflict = await Candidate.findOne({
    organizationId,
    jobId: { $in: jobIds },
    interviewTime: selectedTime,
    _id: { $ne: candidateId },
    status: 'interview_scheduled',
  });

  if (interviewerConflict !== null) {
    throw new Error('Selected slot is no longer available');
  }

  const available = await getAvailableSlots(organizationId, interviewerEmail);
  const isListed = available.some((slot) => slot.start === iso);

  if (!isListed) {
    throw new Error('Selected slot is no longer available');
  }
}

function generateMeetingLinks(
  candidateId: string,
  candidateName: string,
): {
  meetingRoomId: string;
  candidateMeetingLink: string;
  interviewerMeetingLink: string;
} {
  const meetingRoomId = generateMeetingRoomName(candidateId);

  return {
    meetingRoomId,
    candidateMeetingLink: buildCandidateMeetingUrl(meetingRoomId, candidateName),
    interviewerMeetingLink: buildInterviewerMeetingUrl(meetingRoomId),
  };
}

export type BookInterviewResult = {
  meetingLink: string;
  interviewerMeetingLink: string;
  interviewTime: Date;
  calendarEventId: string;
  googleCalendarUrl: string;
};

export async function bookInterview(
  candidateId: string,
  organizationId: string,
  selectedTime: Date,
  interviewerEmail: string,
  options?: {
    candidateName?: string;
    candidateEmail?: string;
    jobTitle?: string;
  },
): Promise<BookInterviewResult> {
  const candidate = await Candidate.findOne({
    _id: candidateId,
    organizationId,
  });

  if (candidate === null) {
    throw new Error('Candidate not found');
  }

  if (candidate.interviewTime !== undefined && candidate.status === 'interview_scheduled') {
    throw new Error('Interview already scheduled for this candidate');
  }

  await assertSlotStillAvailable(
    organizationId,
    interviewerEmail,
    selectedTime,
    candidateId,
  );

  const {
    meetingRoomId,
    candidateMeetingLink,
    interviewerMeetingLink,
  } = generateMeetingLinks(candidateId, candidate.name);

  const calendarEvent = buildInterviewCalendarEvent({
    candidateId,
    jobTitle: options?.jobTitle ?? 'Open Position',
    interviewTime: selectedTime,
    candidateName: options?.candidateName ?? candidate.name,
    candidateEmail: options?.candidateEmail ?? candidate.email,
    interviewerEmail,
    candidateMeetingLink,
    interviewerMeetingLink,
  });
  const googleCalendarUrl = buildGoogleCalendarUrl(calendarEvent);
  const icsContent = buildInterviewIcs(calendarEvent);

  let calendarEventId = `sim-${candidateId}-${selectedTime.getTime()}`;

  if (isCalComConfigured()) {
    const eventTypeId = await resolveCalComEventTypeId();

    if (eventTypeId !== null) {
      const calBooking = await createCalComBooking({
        eventTypeId,
        start: selectedTime,
        candidateName: options?.candidateName ?? candidate.name,
        candidateEmail: options?.candidateEmail ?? candidate.email,
        interviewerEmail,
        jobTitle: options?.jobTitle ?? 'Open Position',
        meetingUrl: candidateMeetingLink,
      });

      if (calBooking !== null) {
        calendarEventId = calBooking.uid;
      }
    }
  }

  const updated = await Candidate.findOneAndUpdate(
    {
      _id: candidateId,
      organizationId,
      $or: [
        { interviewTime: { $exists: false } },
        { interviewTime: null },
      ],
    },
    {
      interviewTime: selectedTime,
      meetingRoomId,
      meetingLink: candidateMeetingLink,
      calendarEventId,
      status: 'interview_scheduled',
    },
    { new: true },
  );

  if (updated === null) {
    throw new Error('Selected slot is no longer available');
  }

  const finalConflict = await Candidate.findOne({
    organizationId,
    interviewTime: selectedTime,
    _id: { $ne: candidateId },
    status: 'interview_scheduled',
  });

  if (finalConflict !== null) {
    await Candidate.findOneAndUpdate(
      { _id: candidateId, organizationId },
      {
        $unset: { interviewTime: 1, meetingLink: 1, meetingRoomId: 1, calendarEventId: 1 },
        status: 'test_completed',
      },
    );
    throw new Error('Selected slot is no longer available');
  }

  console.log(
    `[calendar] Booked interview for candidate ${candidateId} at ${selectedTime.toISOString()}`,
  );
  console.log(`[calendar] Meeting room: ${meetingRoomId}`);
  console.log(`[calendar] Interviewer (host) link: ${interviewerMeetingLink}`);

  if (
    options?.candidateEmail !== undefined &&
    options.candidateName !== undefined
  ) {
    await emailService.sendInterviewConfirmation(
      options.candidateEmail,
      options.candidateName,
      interviewerEmail,
      selectedTime,
      candidateMeetingLink,
      interviewerMeetingLink,
      options.jobTitle ?? 'Open Position',
      {
        googleCalendarUrl,
        icsContent,
      },
    );
  }

  return {
    meetingLink: candidateMeetingLink,
    interviewerMeetingLink,
    interviewTime: selectedTime,
    calendarEventId,
    googleCalendarUrl,
  };
}
