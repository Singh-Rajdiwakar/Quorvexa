import { Schema, model } from 'mongoose';

const chatSchema = new Schema(
  {
    type: { type: String, enum: ['dm', 'group'], required: true },
    members: [
      {
        userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
        role: { type: String, enum: ['owner', 'admin', 'moderator', 'member'], default: 'member' },
        mutedUntil: { type: Date, default: null },
        archived: { type: Boolean, default: false }
      }
    ],
    lastMessageId: { type: Schema.Types.ObjectId, ref: 'Message', default: null },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    groupName: { type: String, default: '' },
    groupAvatar: { type: String, default: '' },
    inviteCode: { type: String, default: '' }
  },
  { timestamps: true }
);

chatSchema.index({ 'members.userId': 1, updatedAt: -1 });

export default model('Chat', chatSchema);
