import { Schema, model } from 'mongoose';

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    username: { type: String, required: true, unique: true, lowercase: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    avatarUrl: { type: String, default: '' },
    bio: { type: String, default: '' },
    customStatus: { type: String, default: '' },
    isAdmin: { type: Boolean, default: false },
    isBanned: { type: Boolean, default: false },
    privacy: {
      lastSeen: { type: String, enum: ['everyone', 'contacts', 'nobody'], default: 'everyone' },
      readReceipts: { type: Boolean, default: true },
      profilePhoto: { type: String, enum: ['everyone', 'contacts', 'nobody'], default: 'everyone' },
      aboutVisibility: { type: String, enum: ['everyone', 'contacts', 'nobody'], default: 'everyone' },
      whoCanAddToGroups: { type: String, enum: ['everyone', 'contacts', 'nobody'], default: 'everyone' },
      whoCanMessage: { type: String, enum: ['everyone', 'contacts', 'nobody'], default: 'everyone' }
    },
    notificationPrefs: {
      inApp: { type: Boolean, default: true },
      mentionsOnly: { type: Boolean, default: false },
      sound: { type: Boolean, default: true },
      muteUntil: { type: Date, default: null }
    },
    blockedUsers: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    lastSeenAt: { type: Date, default: Date.now },
    refreshTokens: [{ token: String, createdAt: { type: Date, default: Date.now } }],
    deletedAt: { type: Date, default: null }
  },
  { timestamps: true }
);

userSchema.index({ username: 1, email: 1 });

export default model('User', userSchema);
