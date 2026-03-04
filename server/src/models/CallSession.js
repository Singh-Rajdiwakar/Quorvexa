import { Schema, model } from 'mongoose';

const callParticipantSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    status: {
      type: String,
      enum: ['ringing', 'accepted', 'declined', 'missed', 'left'],
      default: 'ringing'
    },
    joinedAt: { type: Date, default: null },
    leftAt: { type: Date, default: null }
  },
  { _id: false }
);

const callSessionSchema = new Schema(
  {
    chatId: { type: Schema.Types.ObjectId, ref: 'Chat', required: true, index: true },
    initiatedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: ['voice', 'video'], default: 'voice' },
    status: { type: String, enum: ['ringing', 'ongoing', 'ended', 'cancelled', 'missed'], default: 'ringing' },
    participants: { type: [callParticipantSchema], default: [] },
    startedAt: { type: Date, default: Date.now },
    endedAt: { type: Date, default: null },
    durationSec: { type: Number, default: 0 }
  },
  { timestamps: true }
);

callSessionSchema.index({ chatId: 1, createdAt: -1 });
callSessionSchema.index({ 'participants.userId': 1, createdAt: -1 });

export default model('CallSession', callSessionSchema);
