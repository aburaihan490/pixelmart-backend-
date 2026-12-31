import mongoose, { Schema, Document, Model } from 'mongoose';
import { ROLE } from '../../constants/roles.js';
import { USER_STATUS } from '../../constants/status.js';

export interface IUser extends Document {
    name: string;
    email: string;
    emailVerified?: boolean;
    image?: string;
    role: ROLE;
    status: USER_STATUS;
    phone?: string;
    bio?: string;
    createdAt: Date;
    updatedAt: Date;
}

/**
 * Maps to the `users` collection owned by Better Auth on the frontend
 * (`user.modelName = 'users'` in client/src/lib/auth.ts).
 * Registration/login/password hashing live in Better Auth (`account` collection),
 * so this model intentionally has no required `password` field.
 */
const userSchema = new Schema<IUser>(
    {
        name: { type: String, required: true, trim: true },
        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
            index: true,
        },
        emailVerified: { type: Boolean, default: false },
        image: { type: String },
        role: {
            type: String,
            enum: Object.values(ROLE),
            default: ROLE.BUYER,
            index: true,
        },
        status: {
            type: String,
            enum: Object.values(USER_STATUS),
            default: USER_STATUS.ACTIVE,
            index: true,
        },
        phone: { type: String, trim: true },
        bio: { type: String, trim: true },
    },
    { timestamps: true, collection: 'users' },
);

const User =
    (mongoose.models.User as Model<IUser>) ||
    mongoose.model<IUser>('User', userSchema);

export default User;
