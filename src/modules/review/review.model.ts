import mongoose, { Schema, Document, Model, Types } from 'mongoose';
import { REVIEW_STATUS } from '../../constants/status.js';

export interface IReview extends Document {
    user: Types.ObjectId;
    product: Types.ObjectId;
    rating: number;
    comment: string;
    status: REVIEW_STATUS;
    createdAt: Date;
    updatedAt: Date;
}

const reviewSchema = new Schema<IReview>(
    {
        user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
        product: { type: Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
        rating: { type: Number, required: true, min: 1, max: 5 },
        comment: { type: String, required: true, trim: true },
        status: {
            type: String,
            enum: Object.values(REVIEW_STATUS),
            default: REVIEW_STATUS.APPROVED,
            index: true,
        },
    },
    { timestamps: true },
);

reviewSchema.index({ user: 1, product: 1 }, { unique: true });

const Review =
    (mongoose.models.Review as Model<IReview>) ||
    mongoose.model<IReview>('Review', reviewSchema);

export default Review;
