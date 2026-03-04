import { Schema, model } from 'mongoose';

const storyViewerSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    viewedAt: { type: Date, default: Date.now }
  },
  { _id: false }
);

const storySchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: ['text', 'image'], default: 'text' },
    text: { type: String, default: '' },
    mediaUrl: { type: String, default: '' },
    background: { type: String, default: 'from-indigo-600 to-cyan-500' },
    viewers: { type: [storyViewerSchema], default: [] },
    expiresAt: { type: Date, required: true }
  },
  { timestamps: true }
);

storySchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
storySchema.index({ createdAt: -1 });

export default model('Story', storySchema);
