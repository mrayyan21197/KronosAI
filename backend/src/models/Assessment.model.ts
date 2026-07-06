import mongoose, { Schema, type Types } from 'mongoose';

export type AssessmentQuestionType = 'text' | 'code';

export interface IAssessmentQuestion {
  id: string;
  text: string;
  type: AssessmentQuestionType;
}

export interface IAssessmentAnswer {
  questionId: string;
  text: string;
}

export interface IAssessment {
  _id: Types.ObjectId;
  candidateId: Types.ObjectId;
  organizationId: Types.ObjectId;
  questions: IAssessmentQuestion[];
  answers?: IAssessmentAnswer[];
  aiScore?: number;
  aiFeedback?: string;
  securityFlags?: string[];
  completedAt?: Date;
  token: string;
  createdAt: Date;
  updatedAt: Date;
}

const assessmentSchema = new Schema<IAssessment>(
  {
    candidateId: {
      type: Schema.Types.ObjectId,
      ref: 'Candidate',
      required: true,
      index: true,
    },
    organizationId: {
      type: Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
      index: true,
    },
    questions: {
      type: [
        {
          id: { type: String, required: true },
          text: { type: String, required: true },
          type: {
            type: String,
            enum: ['text', 'code'] satisfies AssessmentQuestionType[],
            required: true,
          },
        },
      ],
      required: true,
    },
    answers: {
      type: [
        {
          questionId: { type: String, required: true },
          text: { type: String, required: true },
        },
      ],
    },
    aiScore: {
      type: Number,
      min: 0,
      max: 100,
    },
    aiFeedback: {
      type: String,
    },
    securityFlags: {
      type: [String],
    },
    completedAt: {
      type: Date,
    },
    token: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
  },
  {
    timestamps: true,
  },
);

export const Assessment = mongoose.model<IAssessment>(
  'Assessment',
  assessmentSchema,
);
