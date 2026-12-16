import mongoose from 'mongoose';

const tokenUsageSchema = new mongoose.Schema(
  {
    promptTokens: { type: Number, min: 0, default: 0 },
    completionTokens: { type: Number, min: 0, default: 0 },
    totalTokens: { type: Number, min: 0, default: 0 }
  },
  { _id: false }
);

const aiInsightSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      immutable: true
    },
    emailId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Email',
      default: null
    },
    featureType: {
      type: String,
      enum: ['writer', 'rewrite', 'followup', 'sentiment', 'recommendation', 'analytics_qa'],
      required: true
    },
    model: {
      type: String,
      required: true,
      trim: true
    },
    promptSummary: {
      type: String,
      trim: true,
      maxlength: 500,
      default: ''
    },
    structuredOutput: {
      type: mongoose.Schema.Types.Mixed,
      required: true
    },
    tokenUsage: {
      type: tokenUsageSchema,
      default: () => ({})
    }
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc: any, ret: Record<string, any>) {
        ret.id = String(ret._id);
        delete ret._id;
        delete ret.__v;
        return ret;
      }
    }
  }
);

aiInsightSchema.index({ userId: 1, featureType: 1, createdAt: -1 });
aiInsightSchema.index({ userId: 1, emailId: 1, createdAt: -1 });

export const AIInsight = mongoose.model('AIInsight', aiInsightSchema);
