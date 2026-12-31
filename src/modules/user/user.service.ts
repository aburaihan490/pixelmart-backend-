import mongoose from 'mongoose';
import User from './user.model.js';
import { ApiError } from '../../utils/ApiError.js';
import { ROLE } from '../../constants/roles.js';
import { USER_STATUS } from '../../constants/status.js';

const safeUserFields = 'name email image phone bio role status createdAt updatedAt';

const assertValidId = (id: string): void => {
    if (!mongoose.isValidObjectId(id)) {
        throw new ApiError(400, 'Invalid user ID');
    }
};

const getMe = async (userId: string) => {
    const user = await User.findById(userId).select(safeUserFields);
    if (!user) {
        throw new ApiError(404, 'User not found');
    }
    return user;
};

/** Never allow role, status, email, or password changes through profile updates. */
const updateMe = async (
    userId: string,
    input: { name?: string; phone?: string; bio?: string; image?: string },
) => {
    const update: Record<string, string> = {};
    if (input.name !== undefined) update.name = input.name;
    if (input.phone !== undefined) update.phone = input.phone;
    if (input.bio !== undefined) update.bio = input.bio;
    if (input.image !== undefined) update.image = input.image;

    const user = await User.findByIdAndUpdate(userId, { $set: update }, {
        new: true,
        runValidators: true,
    }).select(safeUserFields);

    if (!user) {
        throw new ApiError(404, 'User not found');
    }
    return user;
};

const getAllUsers = async () => {
    return User.find().select(safeUserFields).sort({ createdAt: -1 });
};

const protectOnlyActiveAdmin = async (user: {
    _id: unknown;
    role: string;
    status: string;
}) => {
    if (user.role !== ROLE.ADMIN || user.status !== USER_STATUS.ACTIVE) return;

    const activeAdmins = await User.countDocuments({
        role: ROLE.ADMIN,
        status: USER_STATUS.ACTIVE,
    });
    if (activeAdmins <= 1) {
        throw new ApiError(409, 'Cannot remove or demote the only active admin');
    }
};

const updateUserRole = async (id: string, role: ROLE) => {
    assertValidId(id);
    const user = await User.findById(id);
    if (!user) {
        throw new ApiError(404, 'User not found');
    }

    if (user.role !== role) {
        await protectOnlyActiveAdmin(user);
    }

    const updated = await User.findByIdAndUpdate(
        id,
        { $set: { role } },
        { new: true, runValidators: true },
    ).select(safeUserFields);

    return updated;
};

const setUserStatus = async (id: string, status: USER_STATUS) => {
    assertValidId(id);
    const user = await User.findById(id);
    if (!user) {
        throw new ApiError(404, 'User not found');
    }

    if (status === USER_STATUS.BLOCKED) {
        await protectOnlyActiveAdmin(user);
    }

    return User.findByIdAndUpdate(
        id,
        { $set: { status } },
        { new: true, runValidators: true },
    ).select(safeUserFields);
};

const blockUser = (id: string) => setUserStatus(id, USER_STATUS.BLOCKED);
const unblockUser = (id: string) => setUserStatus(id, USER_STATUS.ACTIVE);

export const userService = {
    getMe,
    updateMe,
    getAllUsers,
    updateUserRole,
    blockUser,
    unblockUser,
};
