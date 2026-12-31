import mongoose, { Schema, Document, Model, Types } from 'mongoose';
import { SELLER_APPLICATION_STATUS } from '../../constants/status.js';

export interface ISellerApplication extends Document {
    user: Types.ObjectId;
    shopName: string;
    shopSlug: string;
    description: string;
    phone: string;
    address: string;
    documents: string[];
    status: SELLER_APPLICATION_STATUS;
    rejectionReason?: string;
    reviewedBy?: Types.ObjectId;
    reviewedAt?: Date;
    createdAt: Date;
    updatedAt: Date;
}

const sellerApplicationSchema = new Schema<ISellerApplication>(
    {
        user: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            required: true,
            unique: true,
            index: true,
        },
        shopName: { type: String, required: true, trim: true },
        shopSlug: { type: String, required: true, trim: true, unique: true, lowercase: true },
        description: { type: String, required: true, trim: true },
        phone: { type: String, required: true, trim: true },
        address: { type: String, required: true, trim: true },
        documents: { type: [String], default: [] },
        status: {
            type: String,
            enum: Object.values(SELLER_APPLICATION_STATUS),
            default: SELLER_APPLICATION_STATUS.PENDING,
        },
        rejectionReason: { type: String, trim: true },
        reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
        reviewedAt: { type: Date },
    },
    { timestamps: true },
);

const SellerApplication =
    (mongoose.models.SellerApplication as Model<ISellerApplication>) ||
    mongoose.model<ISellerApplication>('SellerApplication', sellerApplicationSchema);

export default SellerApplication;
