import { Schema, model } from 'mongoose';

const readStateSchema = new Schema(
  {
    chatId: { type: Schema.Types.ObjectId, ref: 'Chat', required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    lastSeenMessageId: { type: Schema.Types.ObjectId, ref: 'Message', default: null },
    lastDeliveredMessageId: { type: Schema.Types.ObjectId, ref: 'Message', default: null }
  },
  { timestamps: true }
);

readStateSchema.index({ chatId: 1, userId: 1 }, { unique: true });

export default model('ReadState', readStateSchema);
