import mongoose, { Schema, Document, Model, Types } from 'mongoose';
import { PAYMENT_CURRENCY, PAYMENT_GATEWAY } from '../../constants/payment.js';
import { PAYMENT_STATUS } from '../../constants/status.js';

export interface IPayment extends Document {
    user: Types.ObjectId;
    order: Types.ObjectId;
    tranId: string;
    amount: number;
    currency: string;
    gateway: string;
    status: PAYMENT_STATUS;
    gatewayResponse?: Record<string, unknown>;
    createdAt: Date;
    updatedAt: Date;
}

const paymentSchema = new Schema<IPayment>(
    {
        user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
        order: { type: Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
        tranId: { type: String, required: true, unique: true, index: true },
        amount: { type: Number, required: true, min: 0 },
        currency: { type: String, default: PAYMENT_CURRENCY },
        gateway: { type: String, default: PAYMENT_GATEWAY },
        status: {
            type: String,
            enum: Object.values(PAYMENT_STATUS),
            default: PAYMENT_STATUS.PENDING,
            index: true,
        },
        gatewayResponse: { type: Schema.Types.Mixed },
    },
    { timestamps: true },
);

const Payment =
    (mongoose.models.Payment as Model<IPayment>) ||
    mongoose.model<IPayment>('Payment', paymentSchema);

export default Payment;
