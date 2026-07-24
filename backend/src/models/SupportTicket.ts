import mongoose, { Schema, Types } from 'mongoose';

export interface ISupportTicket {
  user: Types.ObjectId;
  subject: string;
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  priority: 'low' | 'medium' | 'high';
  assignedTo?: Types.ObjectId;
  messages: { sender: Types.ObjectId; body: string; at: Date }[];
  createdAt: Date;
  updatedAt: Date;
}

const ticketSchema = new Schema<ISupportTicket>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    subject: { type: String, required: true },
    status: { type: String, enum: ['open', 'in_progress', 'resolved', 'closed'], default: 'open' },
    priority: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
    assignedTo: { type: Schema.Types.ObjectId, ref: 'User' },
    messages: [{ sender: { type: Schema.Types.ObjectId, ref: 'User' }, body: String, at: { type: Date, default: Date.now } }],
  },
  { timestamps: true }
);

export const SupportTicket = mongoose.model<ISupportTicket>('SupportTicket', ticketSchema);
