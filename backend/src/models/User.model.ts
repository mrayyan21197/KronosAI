import mongoose, { Schema, type Types } from 'mongoose';

export type UserRole = 'super_admin' | 'manager' | 'hr';

export interface IUser {
  _id: Types.ObjectId;
  organizationId: Types.ObjectId;
  email: string;
  passwordHash: string;
  name: string;
  role: UserRole;
  managerId?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    organizationId: {
      type: Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
      index: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
    },
    passwordHash: {
      type: String,
      required: true,
    },
    name: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      required: true,
      enum: ['super_admin', 'manager', 'hr'] satisfies UserRole[],
    },
    managerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
  },
);

userSchema.index({ organizationId: 1, email: 1 });

export const User = mongoose.model<IUser>('User', userSchema);
