import mongoose, { Schema, type Types } from 'mongoose';

export type CandidateStatus =
  | 'parsing'
  | 'evaluated'
  | 'shortlisted'
  | 'test_sent'
  | 'test_completed'
  | 'interview_scheduled'
  | 'rejected'
  | 'selected';

export interface ICandidate {
  _id: Types.ObjectId;
  organizationId: Types.ObjectId;
  jobId?: Types.ObjectId;
  name: string;
  email: string;
  status: CandidateStatus;
  rawResumeText?: string;
  matchScore?: number;
  aiSummary?: string;
  interviewTime?: Date;
  calendarEventId?: string;
  meetingRoomId?: string;
  meetingLink?: string;
  scheduleToken?: string;
  inboundEmailId?: string;
  createdAt: Date;
  updatedAt: Date;
}

const candidateSchema = new Schema<ICandidate>(
  {
    organizationId: {
      type: Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
      index: true,
    },
    jobId: {
      type: Schema.Types.ObjectId,
      ref: 'Job',
      index: true,
    },
    name: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: [
        'parsing',
        'evaluated',
        'shortlisted',
        'test_sent',
        'test_completed',
        'interview_scheduled',
        'rejected',
        'selected',
      ] satisfies CandidateStatus[],
      default: 'parsing',
    },
    rawResumeText: {
      type: String,
    },
    matchScore: {
      type: Number,
      min: 0,
      max: 100,
    },
    aiSummary: {
      type: String,
    },
    interviewTime: {
      type: Date,
    },
    calendarEventId: {
      type: String,
    },
    meetingRoomId: {
      type: String,
    },
    meetingLink: {
      type: String,
    },
    scheduleToken: {
      type: String,
      index: true,
    },
    inboundEmailId: {
      type: String,
      unique: true,
      sparse: true,
      index: true,
    },
  },
  {
    timestamps: true,
  },
);

candidateSchema.index({ organizationId: 1, status: 1 });
candidateSchema.index({ organizationId: 1, jobId: 1 });

export const Candidate = mongoose.model<ICandidate>(
  'Candidate',
  candidateSchema,
);
