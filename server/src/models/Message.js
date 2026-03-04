import { Schema, model } from 'mongoose';

const messageSchema = new Schema(
  {
    chatId: { type: Schema.Types.ObjectId, ref: 'Chat', required: true, index: true },
    senderId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: ['text', 'image', 'file', 'audio', 'sticker'], default: 'text' },
    text: { type: String, default: '' },
    mediaUrl: { type: String, default: '' },
    fileMeta: {
      name: String,
      mimeType: String,
      size: Number
    },
    replyToMessageId: { type: Schema.Types.ObjectId, ref: 'Message', default: null },
    deletedFor: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    editedAt: { type: Date, default: null },
    reactions: [
      {
        userId: { type: Schema.Types.ObjectId, ref: 'User' },
        emoji: String
      }
    ],
    deliveredTo: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    seenBy: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    clientTempId: { type: String, default: '' }
  },
  { timestamps: true }
);

messageSchema.index({ chatId: 1, createdAt: -1 });
messageSchema.index({ text: 'text' });

export default model('Message', messageSchema);
