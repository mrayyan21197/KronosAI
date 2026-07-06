const INTERVIEW_DURATION_MS = 60 * 60 * 1000;

function formatIcsUtc(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\n/g, '\\n');
}

function foldIcsLine(line: string): string {
  if (line.length <= 75) {
    return line;
  }

  const parts: string[] = [line.slice(0, 75)];

  for (let index = 75; index < line.length; index += 74) {
    parts.push(` ${line.slice(index, index + 74)}`);
  }

  return parts.join('\r\n');
}

export type InterviewCalendarEvent = {
  uid: string;
  title: string;
  description: string;
  location: string;
  start: Date;
  end: Date;
  organizerEmail: string;
  organizerName: string;
  attendeeEmail: string;
  attendeeName: string;
};

export function buildInterviewCalendarEvent(params: {
  candidateId: string;
  jobTitle: string;
  interviewTime: Date;
  candidateName: string;
  candidateEmail: string;
  interviewerEmail: string;
  candidateMeetingLink: string;
  interviewerMeetingLink: string;
}): InterviewCalendarEvent {
  const start = params.interviewTime;
  const end = new Date(start.getTime() + INTERVIEW_DURATION_MS);
  const title = `Technical Interview — ${params.jobTitle}`;
  const description = [
    `Interview for ${params.jobTitle}.`,
    '',
    `Candidate meeting link: ${params.candidateMeetingLink}`,
    `Interviewer (host) link: ${params.interviewerMeetingLink}`,
    '',
    'The interviewer joins as moderator and admits the candidate from the waiting room.',
  ].join('\n');

  return {
    uid: `kronos-interview-${params.candidateId}-${start.getTime()}@kronos-hr`,
    title,
    description,
    location: params.candidateMeetingLink,
    start,
    end,
    organizerEmail: params.interviewerEmail,
    organizerName: params.interviewerEmail.split('@')[0] ?? 'Interviewer',
    attendeeEmail: params.candidateEmail,
    attendeeName: params.candidateName,
  };
}

export function buildInterviewIcs(event: InterviewCalendarEvent): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Kronos HR//Interview Scheduler//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:REQUEST',
    'BEGIN:VEVENT',
    foldIcsLine(`UID:${event.uid}`),
    foldIcsLine(`DTSTAMP:${formatIcsUtc(new Date())}`),
    foldIcsLine(`DTSTART:${formatIcsUtc(event.start)}`),
    foldIcsLine(`DTEND:${formatIcsUtc(event.end)}`),
    foldIcsLine(`SUMMARY:${escapeIcsText(event.title)}`),
    foldIcsLine(`DESCRIPTION:${escapeIcsText(event.description)}`),
    foldIcsLine(`LOCATION:${escapeIcsText(event.location)}`),
    foldIcsLine(
      `ORGANIZER;CN=${escapeIcsText(event.organizerName)}:mailto:${event.organizerEmail}`,
    ),
    foldIcsLine(
      `ATTENDEE;CUTYPE=INDIVIDUAL;ROLE=REQ-PARTICIPANT;PARTSTAT=NEEDS-ACTION;RSVP=TRUE;CN=${escapeIcsText(event.attendeeName)}:mailto:${event.attendeeEmail}`,
    ),
    foldIcsLine(
      `ATTENDEE;CUTYPE=INDIVIDUAL;ROLE=CHAIR;PARTSTAT=ACCEPTED;RSVP=FALSE;CN=${escapeIcsText(event.organizerName)}:mailto:${event.organizerEmail}`,
    ),
    'STATUS:CONFIRMED',
    'SEQUENCE:0',
    'TRANSP:OPAQUE',
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  return `${lines.join('\r\n')}\r\n`;
}

export function buildGoogleCalendarUrl(event: InterviewCalendarEvent): string {
  const url = new URL('https://calendar.google.com/calendar/render');
  url.searchParams.set('action', 'TEMPLATE');
  url.searchParams.set('text', event.title);
  url.searchParams.set(
    'dates',
    `${formatIcsUtc(event.start)}/${formatIcsUtc(event.end)}`,
  );
  url.searchParams.set('details', event.description);
  url.searchParams.set('location', event.location);
  url.searchParams.set('add', `${event.attendeeEmail},${event.organizerEmail}`);

  return url.toString();
}
