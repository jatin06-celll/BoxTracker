import mongoose from 'mongoose';

const encryptedCredentialsSchema = new mongoose.Schema(
  {
    ciphertext: { type: String, required: true },
    iv: { type: String, required: true },
    authTag: { type: String, required: true }
  },
  { _id: false }
);

const connectedAccountSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      immutable: true
    },
    provider: {
      type: String,
      enum: ['gmail'],
      required: true,
      immutable: true
    },
    emailAddress: {
      type: String,
      required: true,
      lowercase: true,
      trim: true
    },
    displayName: {
      type: String,
      trim: true,
      maxlength: 120,
      default: ''
    },
    status: {
      type: String,
      enum: ['connected', 'error', 'revoked', 'disconnected'],
      default: 'connected'
    },
    encryptedCredentials: {
      type: encryptedCredentialsSchema,
      select: false,
      default: null
    },
    oauthScopes: {
      type: [String],
      default: []
    },
    tokenExpiresAt: {
      type: Date,
      default: null
    },
    lastVerifiedAt: {
      type: Date,
      default: null
    },
    lastError: {
      type: String,
      maxlength: 500,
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
        delete ret.encryptedCredentials;
        return ret;
      }
    }
  }
);

connectedAccountSchema.index({ userId: 1, provider: 1, emailAddress: 1 }, { unique: true });
connectedAccountSchema.index({ userId: 1, status: 1, updatedAt: -1 });

export const ConnectedAccount = mongoose.model('ConnectedAccount', connectedAccountSchema);
