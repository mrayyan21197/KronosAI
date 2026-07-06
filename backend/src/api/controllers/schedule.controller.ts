import { z } from 'zod';
import { Candidate } from '../../models/Candidate.model';
import { Job } from '../../models/Job.model';
import {
  bookInterview,
  getAvailableSlots,
} from '../../services/calendar.service';
import { resolveDefaultInterviewerEmail } from '../../services/email.routing';
import {
  resolveCandidateMeetingLink,
  resolveInterviewerMeetingLink,
} from '../../services/meeting.service';
import { ApiError } from '../../utils/ApiError';
import { asyncHandler } from '../../utils/asyncHandler';

export const getScheduleSlots = asyncHandler(async (req, res) => {
  const { token } = req.params;

  if (typeof token !== 'string' || token.trim().length === 0) {
    throw new ApiError(404, 'Scheduling invite not found');
  }

  const candidate = await Candidate.findOne({ scheduleToken: token });

  if (candidate === null) {
    throw new ApiError(404, 'Scheduling invite not found');
  }

  if (
    candidate.interviewTime !== undefined &&
    candidate.status === 'interview_scheduled'
  ) {
    res.status(200).json({
      success: true,
      candidateName: candidate.name,
      jobTitle: await resolveJobTitle(candidate),
      alreadyBooked: true,
      interviewTime: candidate.interviewTime.toISOString(),
      meetingLink: resolveCandidateMeetingLink(candidate),
      slots: [],
    });
    return;
  }

  const job =
    candidate.jobId !== undefined
      ? await Job.findOne({
          _id: candidate.jobId,
          organizationId: candidate.organizationId,
        })
      : null;

  const interviewerEmail =
    job?.assignedInterviewerEmail ?? resolveDefaultInterviewerEmail();

  const slots = await getAvailableSlots(
    candidate.organizationId.toString(),
    interviewerEmail,
  );

  res.status(200).json({
    success: true,
    candidateName: candidate.name,
    jobTitle: job?.title ?? 'Open Position',
    interviewerEmail,
    timezone: 'All times are ISO-8601 UTC; displayed in your local timezone by the browser.',
    alreadyBooked: false,
    slots,
  });
});

export const bookScheduleSlot = asyncHandler(async (req, res) => {
  const { token } = req.params;
  const parsed = z
    .object({ selectedTime: z.string().datetime() })
    .safeParse(req.body);

  if (typeof token !== 'string' || token.trim().length === 0) {
    throw new ApiError(404, 'Scheduling invite not found');
  }

  if (!parsed.success) {
    throw new ApiError(400, 'selectedTime must be a valid ISO-8601 datetime');
  }

  const candidate = await Candidate.findOne({ scheduleToken: token });

  if (candidate === null) {
    throw new ApiError(404, 'Scheduling invite not found');
  }

  if (
    candidate.interviewTime !== undefined &&
    candidate.status === 'interview_scheduled'
  ) {
    throw new ApiError(409, 'Interview already scheduled for this invite');
  }

  const job =
    candidate.jobId !== undefined
      ? await Job.findOne({
          _id: candidate.jobId,
          organizationId: candidate.organizationId,
        })
      : null;

  const interviewerEmail =
    job?.assignedInterviewerEmail ?? resolveDefaultInterviewerEmail();
  const selectedTime = new Date(parsed.data.selectedTime);

  if (Number.isNaN(selectedTime.getTime())) {
    throw new ApiError(400, 'selectedTime must be a valid ISO-8601 datetime');
  }

  try {
    const result = await bookInterview(
      candidate._id.toString(),
      candidate.organizationId.toString(),
      selectedTime,
      interviewerEmail,
      {
        candidateName: candidate.name,
        candidateEmail: candidate.email,
        jobTitle: job?.title ?? 'Open Position',
      },
    );

    res.status(200).json({
      success: true,
      message: 'Interview scheduled successfully',
      meetingLink: result.meetingLink,
      interviewTime: result.interviewTime.toISOString(),
      googleCalendarUrl: result.googleCalendarUrl,
    });
  } catch (error) {
    throw new ApiError(
      409,
      error instanceof Error ? error.message : 'Unable to book selected slot',
    );
  }
});

async function resolveJobTitle(
  candidate: {
    jobId?: import('mongoose').Types.ObjectId;
    organizationId: import('mongoose').Types.ObjectId;
  },
): Promise<string> {
  if (candidate.jobId === undefined) {
    return 'Open Position';
  }

  const job = await Job.findOne({
    _id: candidate.jobId,
    organizationId: candidate.organizationId,
  }).select('title');

  return job?.title ?? 'Open Position';
}
