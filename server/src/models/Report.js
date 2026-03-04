import { Schema, model } from 'mongoose';

const reportSchema = new Schema(
  {
    reporterId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    targetUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    chatId: { type: Schema.Types.ObjectId, ref: 'Chat', default: null },
    reason: { type: String, required: true, trim: true },
    status: { type: String, enum: ['open', 'reviewed', 'resolved', 'dismissed'], default: 'open' },
    notes: { type: String, default: '' },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null }
  },
  { timestamps: true }
);

reportSchema.index({ status: 1, createdAt: -1 });

export default model('Report', reportSchema);
