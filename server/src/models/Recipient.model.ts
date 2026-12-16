import mongoose from 'mongoose';

const recipientSchema = new mongoose.Schema(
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
    recipientEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true
    },
    recipientName: {
      type: String,
      trim: true,
      maxlength: 120,
      default: ''
    },
    openToken: {
      type: String,
      required: true,
      unique: true,
      immutable: true
    },
    deliveryStatus: {
      type: String,
      enum: ['pending', 'sent', 'failed'],
      default: 'pending'
    },
    deliveryError: {
      type: String,
      maxlength: 500,
      default: null
    },
    sentAt: {
      type: Date,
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

recipientSchema.index({ emailId: 1, recipientEmail: 1 }, { unique: true });
recipientSchema.index({ userId: 1, emailId: 1 });
recipientSchema.index({ userId: 1, recipientEmail: 1, createdAt: -1 });

export const Recipient = mongoose.model('Recipient', recipientSchema);
