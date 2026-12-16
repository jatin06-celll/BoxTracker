import mongoose from 'mongoose';

const trackingEventSchema = new mongoose.Schema(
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
      required: true,
      immutable: true
    },
    recipientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Recipient',
      required: true,
      immutable: true
    },
    eventType: {
      type: String,
      enum: ['open', 'click'],
      required: true,
      immutable: true
    },
    linkId: {
      type: String,
      default: null,
      immutable: true
    },
    destinationUrl: {
      type: String,
      default: null,
      immutable: true
    },
    classification: {
      type: String,
      enum: ['likely_human', 'proxy_or_mpp', 'bot_or_scanner', 'unknown'],
      default: 'unknown'
    },
    classificationReason: {
      type: String,
      maxlength: 250,
      default: ''
    },
    ipHash: {
      type: String,
      default: ''
    },
    userAgent: {
      type: String,
      maxlength: 512,
      default: ''
    },
    referer: {
      type: String,
      maxlength: 512,
      default: ''
    },
    occurredAt: {
      type: Date,
      default: Date.now,
      required: true,
      immutable: true
    },
    isDemo: {
      type: Boolean,
      default: false
    }
  },
  {
    // Raw tracking events are append-only
    timestamps: { createdAt: true, updatedAt: false },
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

trackingEventSchema.pre('validate', function validateClickFields(next) {
  if (this.eventType === 'click' && (!this.linkId || !this.destinationUrl)) {
    return next(new Error('linkId and destinationUrl are required for click tracking events.'));
  }
  return next();
});

trackingEventSchema.index({ userId: 1, occurredAt: -1 });
trackingEventSchema.index({ userId: 1, emailId: 1, eventType: 1, occurredAt: -1 });
trackingEventSchema.index({ userId: 1, recipientId: 1, occurredAt: -1 });

export const TrackingEvent = mongoose.model('TrackingEvent', trackingEventSchema);
