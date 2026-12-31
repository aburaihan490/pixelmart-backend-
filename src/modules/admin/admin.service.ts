import User from '../user/user.model.js';
import Category from '../category/category.model.js';
import Product from '../product/product.model.js';
import SellerApplication from '../seller/sellerApplication.model.js';
import Order from '../order/order.model.js';
import Payment from '../payment/payment.model.js';
import Review from '../review/review.model.js';
import { ROLE } from '../../constants/roles.js';
import {
    PAYMENT_STATUS,
    PRODUCT_STATUS,
    SELLER_APPLICATION_STATUS,
    USER_STATUS,
} from '../../constants/status.js';

const monthLabel = {
    $dateToString: {
        format: '%b %Y',
        date: {
            $dateFromParts: {
                year: '$_id.year',
                month: '$_id.month',
            },
        },
    },
};

const getDashboard = async () => {
    const [
        usersByRole,
        blockedUsers,
        categories,
        productsByStatus,
        applicationsByStatus,
        ordersByStatus,
        reviews,
        successfulPayments,
        recentOrders,
        monthlySales,
        userRegistrations,
        categoryDistribution,
    ] = await Promise.all([
        User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
        User.countDocuments({ status: USER_STATUS.BLOCKED }),
        Category.countDocuments(),
        Product.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
        SellerApplication.aggregate([
            { $group: { _id: '$status', count: { $sum: 1 } } },
        ]),
        Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
        Review.countDocuments(),
        Payment.aggregate([
            { $match: { status: PAYMENT_STATUS.SUCCESS } },
            { $group: { _id: null, count: { $sum: 1 }, revenue: { $sum: '$amount' } } },
        ]),
        Order.find().sort({ createdAt: -1 }).limit(5).populate('user', 'name email'),
        Payment.aggregate([
            { $match: { status: PAYMENT_STATUS.SUCCESS } },
            {
                $group: {
                    _id: {
                        year: { $year: '$createdAt' },
                        month: { $month: '$createdAt' },
                    },
                    sales: { $sum: 1 },
                    revenue: { $sum: '$amount' },
                },
            },
            { $sort: { '_id.year': 1, '_id.month': 1 } },
            { $limit: 12 },
            { $project: { _id: 0, month: monthLabel, sales: 1, revenue: 1 } },
        ]),
        User.aggregate([
            {
                $group: {
                    _id: {
                        year: { $year: '$createdAt' },
                        month: { $month: '$createdAt' },
                    },
                    users: { $sum: 1 },
                },
            },
            { $sort: { '_id.year': 1, '_id.month': 1 } },
            { $limit: 12 },
            { $project: { _id: 0, month: monthLabel, users: 1 } },
        ]),
        Product.aggregate([
            { $group: { _id: '$category', count: { $sum: 1 } } },
            {
                $lookup: {
                    from: 'categories',
                    localField: '_id',
                    foreignField: '_id',
                    as: 'category',
                },
            },
            { $unwind: { path: '$category', preserveNullAndEmptyArrays: true } },
            {
                $project: {
                    _id: 0,
                    name: { $ifNull: ['$category.name', 'Uncategorized'] },
                    count: 1,
                },
            },
            { $sort: { count: -1 } },
            { $limit: 8 },
        ]),
    ]);

    const toMap = (rows: Array<{ _id: string; count: number }>) =>
        Object.fromEntries(rows.map((row) => [row._id, row.count]));
    const sumCounts = (counts: Record<string, number>) =>
        Object.values(counts).reduce((total, count) => total + count, 0);

    const usersByRoleMap = toMap(usersByRole);
    const productsByStatusMap = toMap(productsByStatus);
    const applicationsByStatusMap = toMap(applicationsByStatus);
    const ordersByStatusMap = toMap(ordersByStatus);
    const verifiedGrossRevenue = successfulPayments[0]?.revenue || 0;

    return {
        // Flat totals & chart series consumed by the admin overview page
        totalUsers: sumCounts(usersByRoleMap),
        totalSellers: usersByRoleMap[ROLE.SELLER] || 0,
        totalBuyers: usersByRoleMap[ROLE.BUYER] || 0,
        totalProducts: sumCounts(productsByStatusMap),
        pendingApprovals:
            (productsByStatusMap[PRODUCT_STATUS.PENDING] || 0) +
            (applicationsByStatusMap[SELLER_APPLICATION_STATUS.PENDING] || 0),
        totalOrders: sumCounts(ordersByStatusMap),
        verifiedGrossRevenue,
        monthlySales,
        userRegistrations,
        categoryDistribution,

        // Detailed breakdowns kept for existing consumers
        users: {
            byRole: usersByRoleMap,
            blocked: blockedUsers,
        },
        categories,
        products: {
            byStatus: productsByStatusMap,
        },
        sellerApplications: {
            byStatus: applicationsByStatusMap,
        },
        orders: {
            byStatus: ordersByStatusMap,
        },
        reviews,
        payments: {
            successfulCount: successfulPayments[0]?.count || 0,
            totalRevenue: verifiedGrossRevenue,
        },
        recentOrders,
    };
};

export const adminService = { getDashboard };
