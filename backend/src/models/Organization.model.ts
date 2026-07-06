import mongoose, { Schema, type Types } from 'mongoose';

export interface IOrganization {
  _id: Types.ObjectId;
  name: string;
  slug: string;
  scoringThreshold: number;
  piiScrubbingEnabled: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const organizationSchema = new Schema<IOrganization>(
  {
    name: {
      type: String,
      required: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
    },
    scoringThreshold: {
      type: Number,
      default: 70,
    },
    piiScrubbingEnabled: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  },
);

export const Organization = mongoose.model<IOrganization>(
  'Organization',
  organizationSchema,
);
