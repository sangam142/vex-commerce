import mongoose, { Schema, Types } from 'mongoose';

export interface IReview {
  product: Types.ObjectId;
  user: Types.ObjectId;
  order?: Types.ObjectId;
  rating: number;
  title?: string;
  comment: string;
  photos: string[];
  isVerifiedPurchase: boolean;
  helpfulVotes: Types.ObjectId[];
  reported: boolean;
  isApproved: boolean;
}

const reviewSchema = new Schema<IReview>(
  {
    product: { type: Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    order: { type: Schema.Types.ObjectId, ref: 'Order' },
    rating: { type: Number, required: true, min: 1, max: 5 },
    title: String,
    comment: { type: String, required: true },
    photos: [String],
    isVerifiedPurchase: { type: Boolean, default: false },
    helpfulVotes: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    reported: { type: Boolean, default: false },
    isApproved: { type: Boolean, default: true },
  },
  { timestamps: true }
);

reviewSchema.index({ product: 1, user: 1 }, { unique: true });

export const Review = mongoose.model<IReview>('Review', reviewSchema);
