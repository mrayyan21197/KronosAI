import mongoose, { Schema, type Types } from 'mongoose';

export interface IPlatformLog {
  _id: Types.ObjectId;
  message: string;
  createdAt: Date;
}

const platformLogSchema = new Schema<IPlatformLog>(
  {
    message: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  },
);

platformLogSchema.index({ createdAt: -1 });

export const PlatformLog = mongoose.model<IPlatformLog>(
  'PlatformLog',
  platformLogSchema,
);

export async function appendPlatformLog(message: string): Promise<void> {
  await PlatformLog.create({ message });
}
