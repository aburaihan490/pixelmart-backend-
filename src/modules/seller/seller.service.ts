import { Types } from 'mongoose';
import SellerApplication from './sellerApplication.model.js';
import User from '../user/user.model.js';
import { ApiError } from '../../utils/ApiError.js';
import { ROLE } from '../../constants/roles.js';
import { SELLER_APPLICATION_STATUS } from '../../constants/status.js';
import { generateShopSlug } from './seller.validation.js';

interface ApplyInput {
    shopName: string;
    shopSlug?: string;
    description: string;
    phone: string;
    address: string;
    documents?: string[];
}

const apply = async (userId: string, input: ApplyInput) => {
    const user = await User.findById(userId);
    if (!user) {
        throw new ApiError(404, 'User not found');
    }

    if (user.role === ROLE.SELLER || user.role === ROLE.ADMIN) {
        throw new ApiError(409, 'You are already a seller');
    }

    const existing = await SellerApplication.findOne({ user: userId });
    if (existing) {
        throw new ApiError(409, 'You have already submitted an application');
    }

    const shopSlug = input.shopSlug || generateShopSlug(input.shopName);
    const slugTaken = await SellerApplication.exists({ shopSlug });
    if (slugTaken) {
        throw new ApiError(409, 'Shop slug is already taken');
    }

    return SellerApplication.create({ ...input, shopSlug, user: userId });
};

const getApplication = async (userId: string) => {
    const application = await SellerApplication.findOne({ user: userId }).populate(
        'user',
        'name email phone',
    );

    if (!application) {
        throw new ApiError(404, 'No seller application found');
    }

    return application;
};

const getAllApplications = async () => {
    return SellerApplication.find()
        .populate('user', 'name email phone role')
        .populate('reviewedBy', 'name email')
        .sort({ createdAt: -1 });
};

const approveApplication = async (applicationId: string, adminId: string) => {
    const application = await SellerApplication.findById(applicationId);
    if (!application) {
        throw new ApiError(404, 'Seller application not found');
    }

    if (application.status === SELLER_APPLICATION_STATUS.APPROVED) {
        throw new ApiError(409, 'Application is already approved');
    }

    application.status = SELLER_APPLICATION_STATUS.APPROVED;
    application.reviewedBy = new Types.ObjectId(adminId);
    application.reviewedAt = new Date();
    application.rejectionReason = undefined;
    await application.save();

    await User.findByIdAndUpdate(application.user, { role: ROLE.SELLER });

    return application;
};

const rejectApplication = async (
    applicationId: string,
    adminId: string,
    reason: string,
) => {
    const application = await SellerApplication.findById(applicationId);
    if (!application) {
        throw new ApiError(404, 'Seller application not found');
    }

    application.status = SELLER_APPLICATION_STATUS.REJECTED;
    application.rejectionReason = reason;
    application.reviewedBy = new Types.ObjectId(adminId);
    application.reviewedAt = new Date();
    await application.save();

    return application;
};

export const sellerService = {
    apply,
    getApplication,
    getAllApplications,
    approveApplication,
    rejectApplication,
};
