import crypto from 'crypto';

const JITSI_DOMAIN = 'meet.jit.si';

function buildJitsiHash(
  config: Record<string, boolean | string>,
  displayName?: string,
): string {
  const params = Object.entries(config).map(
    ([key, value]) => `config.${key}=${String(value)}`,
  );

  if (displayName !== undefined && displayName.length > 0) {
    params.push(`userInfo.displayName=${encodeURIComponent(displayName)}`);
  }

  return `#${params.join('&')}`;
}

export function generateMeetingRoomName(candidateId: string): string {
  const suffix = crypto.randomBytes(12).toString('hex');
  return `hr-interview-${candidateId}-${suffix}`;
}

/** Interviewer joins as host — no lobby, enters the room directly as moderator. */
export function buildInterviewerMeetingUrl(
  roomName: string,
  displayName = 'Interviewer',
): string {
  const hash = buildJitsiHash(
    {
      enableLobby: false,
      prejoinPageEnabled: false,
      startWithAudioMuted: false,
      startWithVideoMuted: false,
    },
    displayName,
  );

  return `https://${JITSI_DOMAIN}/${roomName}${hash}`;
}

/** Candidate waits in the lobby until the interviewer admits them. */
export function buildCandidateMeetingUrl(
  roomName: string,
  displayName = 'Candidate',
): string {
  const hash = buildJitsiHash(
    {
      enableLobby: true,
      prejoinPageEnabled: true,
    },
    displayName,
  );

  return `https://${JITSI_DOMAIN}/${roomName}${hash}`;
}

export function extractRoomNameFromMeetingLink(link: string): string | null {
  try {
    const url = new URL(link);
    const room = url.pathname.replace(/^\/+/, '');
    return room.length > 0 ? room : null;
  } catch {
    return null;
  }
}

export function resolveMeetingRoomName(candidate: {
  meetingRoomId?: string;
  meetingLink?: string;
}): string | null {
  if (
    candidate.meetingRoomId !== undefined &&
    candidate.meetingRoomId.length > 0
  ) {
    return candidate.meetingRoomId;
  }

  if (candidate.meetingLink !== undefined) {
    return extractRoomNameFromMeetingLink(candidate.meetingLink);
  }

  return null;
}

export function resolveCandidateMeetingLink(candidate: {
  meetingRoomId?: string;
  meetingLink?: string;
  name?: string;
}): string | undefined {
  const roomName = resolveMeetingRoomName(candidate);

  if (roomName === null) {
    return candidate.meetingLink;
  }

  return buildCandidateMeetingUrl(roomName, candidate.name ?? 'Candidate');
}

export function resolveInterviewerMeetingLink(candidate: {
  meetingRoomId?: string;
  meetingLink?: string;
}): string | undefined {
  const roomName = resolveMeetingRoomName(candidate);

  if (roomName === null) {
    return undefined;
  }

  return buildInterviewerMeetingUrl(roomName);
}
