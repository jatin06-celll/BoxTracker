import mongoose from 'mongoose';

const trackedLinkSchema = new mongoose.Schema(
  {
    linkId: {
      type: String,
      required: true,
      trim: true
    },
    destinationUrl: {
      type: String,
      required: true,
      trim: true
    }
  },
  { _id: false }
);

const emailSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      immutable: true
    },
    connectedAccountId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ConnectedAccount',
      required: true
    },
    provider: {
      type: String,
      enum: ['gmail'],
      required: true
    },
    subject: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500
    },
    bodyHtml: {
      type: String,
      required: true
    },
    bodyText: {
      type: String,
      default: ''
    },
    status: {
      type: String,
      enum: ['draft', 'queued', 'sent', 'partial_failure', 'failed'],
      default: 'draft'
    },
    trackingEnabled: {
      type: Boolean,
      default: true
    },
    openTrackingEnabled: {
      type: Boolean,
      default: true
    },
    linkTrackingEnabled: {
      type: Boolean,
      default: true
    },
    trackedLinks: {
      type: [trackedLinkSchema],
      default: []
    },
    providerMessageId: {
      type: String,
      default: null
    },
    sentAt: {
      type: Date,
      default: null
    },
    errorMessage: {
      type: String,
      maxlength: 1000,
      default: null
    },
    idempotencyKey: {
      type: String,
      trim: true,
      maxlength: 128,
      default: null
    },
    isDemo: {
      type: Boolean,
      default: false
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

emailSchema.index({ userId: 1, createdAt: -1 });
emailSchema.index({ userId: 1, status: 1, sentAt: -1 });
emailSchema.index(
  { userId: 1, idempotencyKey: 1 },
  {
    unique: true,
    partialFilterExpression: { idempotencyKey: { $type: 'string' } }
  }
);

export const Email = mongoose.model('Email', emailSchema);
