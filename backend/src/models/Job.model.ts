import mongoose, { Schema, type Types } from 'mongoose';

export type JobStatus = 'open' | 'closed';

export interface IJob {
  _id: Types.ObjectId;
  organizationId: Types.ObjectId;
  title: string;
  description: string;
  requirements: string;
  status: JobStatus;
  expiresAt: Date;
  assignedInterviewerEmail: string;
  embedding?: number[];
  createdAt: Date;
  updatedAt: Date;
}

const jobSchema = new Schema<IJob>(
  {
    organizationId: {
      type: Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
    },
    description: {
      type: String,
      required: true,
    },
    requirements: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ['open', 'closed'] satisfies JobStatus[],
      default: 'open',
    },
    expiresAt: {
      type: Date,
      required: true,
      index: true,
    },
    assignedInterviewerEmail: {
      type: String,
      required: true,
    },
    embedding: {
      type: [Number],
    },
  },
  {
    timestamps: true,
  },
);

jobSchema.index({ organizationId: 1, status: 1 });

export const Job = mongoose.model<IJob>('Job', jobSchema);
