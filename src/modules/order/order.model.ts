import mongoose, { Schema, Document, Model, Types } from 'mongoose';
import { ORDER_STATUS } from '../../constants/status.js';

export interface IOrderItem {
    product: Types.ObjectId;
    seller: Types.ObjectId;
    name: string;
    fileKey: string;
    price: number;
    quantity: number;
}

export interface IOrder extends Document {
    user: Types.ObjectId;
    items: IOrderItem[];
    subtotal: number;
    total: number;
    status: ORDER_STATUS;
    transactionId?: string;
    payment?: Types.ObjectId;
    createdAt: Date;
    updatedAt: Date;
}

const orderItemSchema = new Schema<IOrderItem>(
    {
        product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
        seller: { type: Schema.Types.ObjectId, ref: 'User', required: true },
        name: { type: String, required: true },
        fileKey: { type: String, required: true },
        price: { type: Number, required: true, min: 0 },
        quantity: { type: Number, required: true, min: 1 },
    },
    { _id: false },
);

const orderSchema = new Schema<IOrder>(
    {
        user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
        items: { type: [orderItemSchema], required: true },
        subtotal: { type: Number, required: true, min: 0 },
        total: { type: Number, required: true, min: 0 },
        status: {
            type: String,
            enum: Object.values(ORDER_STATUS),
            default: ORDER_STATUS.PENDING,
            index: true,
        },
        transactionId: { type: String, index: true },
        payment: { type: Schema.Types.ObjectId, ref: 'Payment' },
    },
    { timestamps: true },
);

const Order =
    (mongoose.models.Order as Model<IOrder>) || mongoose.model<IOrder>('Order', orderSchema);

export default Order;
