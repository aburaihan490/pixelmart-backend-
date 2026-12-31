/**
 * Product business logic layer.
 *
 * Controllers validate and authorize requests, then delegate here for:
 *  - catalog querying (search, filtering, sorting, pagination),
 *  - seller/admin product CRUD and moderation,
 *  - private file upload validation.
 *
 * Public/guest queries always resolve to `approved` products; sellers can list
 * all statuses of their OWN products via `getMyProducts` (or by filtering
 * `/api/products?seller=<their own id>` with a valid Bearer token).
 */
import path from 'path';
import { QueryFilter } from 'mongoose';
import Product, { IProduct } from './product.model.js';
import Category from '../category/category.model.js';
import { ApiError } from '../../utils/ApiError.js';
import { PRODUCT_STATUS } from '../../constants/status.js';
import { ROLE } from '../../constants/roles.js';
import {
    ALLOWED_FILE_TYPES,
    MAX_PRODUCT_FILE_SIZE,
    type AllowedFileType,
} from '../../constants/product.js';
import { fileStorageService } from '../../services/fileStorage.service.js';
import { generateSlug } from './product.validation.js';

/** Normalized, Zod-validated query parameters accepted by the catalog/services. */
export interface ProductQuery {
    page: number;
    limit: number;
    category?: string;
    seller?: string;
    search?: string;
    minPrice?: number;
    maxPrice?: number;
    /** Minimum rating; `rating` query param is also accepted as an alias. */
    minRating?: number;
    /** Alias for `minRating` coming from the `?rating=` query parameter. */
    rating?: number;
    fileType?: AllowedFileType | string;
    sort?:
        | 'newest'
        | 'oldest'
        | 'price_asc'
        | 'price_desc'
        | 'rating'
        | 'best_selling';
    status?: PRODUCT_STATUS;
}

/**
 * Generate a unique slug from the product name by appending an incrementing
 * suffix (`-1`, `-2`, ...) whenever the base slug already exists.
 */
const buildUniqueSlug = async (name: string): Promise<string> => {
    const base = generateSlug(name) || 'product';
    let slug = base;
    let counter = 1;

    while (await Product.exists({ slug })) {
        slug = `${base}-${counter++}`;
    }

    return slug;
};

/**
 * Build and execute the shared catalog query.
 *
 * `options.requireApproved !== false` enforces the public rule: only approved
 * products are returned, with `query.status` able to narrow (but never widen)
 * the result. Admin listings and seller-owned listings pass `requireApproved:
 * false` so omitting `status` means "all statuses".
 *
 * Search, category, seller, price, rating, fileType, sorting and pagination are
 * all applied together in a single MongoDB query, and `meta` mirrors the
 * pagination contract expected by the client.
 */
const getProducts = async (
    query: ProductQuery,
    options: { requireApproved?: boolean } = {},
) => {
    const filter: QueryFilter<IProduct> = {};

    // Status gate: public catalog -> approved only; admin/owner -> any status.
    if (options.requireApproved !== false) {
        filter.status = query.status || PRODUCT_STATUS.APPROVED;
    } else if (query.status) {
        filter.status = query.status;
    }

    // Exact-match filters for category and seller (seller is population-ready ObjectId).
    if (query.category) filter.category = query.category;
    if (query.seller) filter.seller = query.seller;

    // Case-insensitive substring search across name, short description and tags.
    if (query.search) {
        filter.$or = [
            { name: { $regex: query.search, $options: 'i' } },
            { shortDescription: { $regex: query.search, $options: 'i' } },
            { tags: { $elemMatch: { $regex: query.search, $options: 'i' } } },
        ];
    }

    // Price range filter on the regular price (min and/or max).
    if (query.minPrice !== undefined || query.maxPrice !== undefined) {
        filter.regularPrice = {};
        if (query.minPrice !== undefined) filter.regularPrice.$gte = query.minPrice;
        if (query.maxPrice !== undefined) filter.regularPrice.$lte = query.maxPrice;
    }

    // Minimum rating filter (products rated at least `minRating`).
    const minRating = query.minRating ?? query.rating;
    if (minRating !== undefined) {
        filter.rating = { $gte: minRating };
    }

    // File type filter for buyers looking for a specific asset format.
    if (query.fileType) {
        filter.fileType = query.fileType;
    }

    // Whitelisted sort keys prevent arbitrary client-controlled sorting.
    const sortMap: Record<NonNullable<ProductQuery['sort']>, Record<string, 1 | -1>> = {
        newest: { createdAt: -1 },
        oldest: { createdAt: 1 },
        price_asc: { regularPrice: 1 },
        price_desc: { regularPrice: -1 },
        rating: { rating: -1 },
        best_selling: { totalSales: -1 },
    };

    const skip = (query.page - 1) * query.limit;

    // Fetch the page and its total count in parallel; populate human-readable
    // category and seller details instead of raw ObjectIds.
    const [items, total] = await Promise.all([
        Product.find(filter)
            .populate('category', 'name slug')
            .populate('seller', 'name email')
            .sort(sortMap[query.sort || 'newest'])
            .skip(skip)
            .limit(query.limit),
        Product.countDocuments(filter),
    ]);

    return {
        items,
        meta: {
            page: query.page,
            limit: query.limit,
            total,
            totalPages: Math.ceil(total / query.limit),
        },
    };
};

/**
 * Fetch a single product by id with populated category/seller.
 * Used by both public detail pages and seller product management.
 */
const getProductById = async (id: string) => {
    const product = await Product.findById(id)
        .populate('category', 'name slug')
        .populate('seller', 'name email');

    if (!product) {
        throw new ApiError(404, 'Product not found');
    }

    return product;
};

/**
 * Seller's "My Products" listing.
 *
 * The seller id always comes from the verified JWT (`req.user.userId`), never
 * from client input, and `requireApproved: false` ensures pending, rejected and
 * archived listings are included alongside approved ones. An optional `status`
 * query parameter can still narrow the seller's own list.
 */
const getMyProducts = async (sellerId: string, query: ProductQuery) => {
    return getProducts(
        { ...query, seller: sellerId },
        { requireApproved: false },
    );
};

/**
 * Create a new product.
 *
 * Verifies the category exists, ensures a unique slug, and forces the initial
 * status: `approved` only when an admin creates it, `pending` for every seller
 * submission (sellers can never approve their own products).
 */
const createProduct = async (
    sellerId: string,
    role: ROLE,
    input: Partial<IProduct> & { name: string },
) => {
    if (!(await Category.exists({ _id: input.category }))) {
        throw new ApiError(400, 'Category does not exist');
    }

    const slug = input.slug || (await buildUniqueSlug(input.name));
    const status =
        role === ROLE.ADMIN ? PRODUCT_STATUS.APPROVED : PRODUCT_STATUS.PENDING;

    return Product.create({
        ...input,
        slug,
        seller: sellerId,
        status,
    });
};

/**
 * Update an existing product (ownership is enforced earlier by middleware).
 *
 * Non-admin callers cannot set `status` or `rejectionReason`; editing product
 * info as a seller returns the listing to `pending` for admin re-approval and
 * clears any previous rejection reason (Save & Resubmit flow).
 */
const updateProduct = async (
    id: string,
    role: ROLE,
    input: Partial<IProduct>,
) => {
    const updateData: Partial<IProduct> = { ...input };

    if (role !== ROLE.ADMIN) {
        delete updateData.status;
        delete updateData.rejectionReason;
        updateData.status = PRODUCT_STATUS.PENDING;
        updateData.rejectionReason = undefined;
    }

    // Prevent two products from claiming the same custom slug.
    if (updateData.slug) {
        const conflict = await Product.findOne({
            slug: updateData.slug,
            _id: { $ne: id },
        });
        if (conflict) {
            throw new ApiError(409, 'Slug is already in use');
        }
    }

    const product = await Product.findByIdAndUpdate(id, updateData, {
        new: true,
        runValidators: true,
    });

    if (!product) {
        throw new ApiError(404, 'Product not found');
    }

    return product;
};

/** Delete a product and remove its private digital file from storage. */
const deleteProduct = async (id: string) => {
    const product = await Product.findByIdAndDelete(id);
    if (!product) {
        throw new ApiError(404, 'Product not found');
    }
    await fileStorageService.deleteFile(product.fileKey);
    return product;
};

/**
 * Validate an uploaded binary product file before saving it to private storage.
 * Returns the private `fileKey`, byte size and normalized file type for use in
 * the subsequent product creation request.
 */
const uploadProductFile = async (
    fileName: string,
    data: Buffer,
): Promise<{ fileKey: string; fileSize: number; fileType: AllowedFileType }> => {
    const extension = path.extname(fileName).replace(/^\./, '').toLowerCase();
    if (!ALLOWED_FILE_TYPES.includes(extension as AllowedFileType)) {
        throw new ApiError(
            400,
            `Unsupported file type. Allowed: ${ALLOWED_FILE_TYPES.join(', ')}`,
        );
    }
    if (!data.length) {
        throw new ApiError(400, 'File is empty');
    }
    if (data.length > MAX_PRODUCT_FILE_SIZE) {
        throw new ApiError(400, 'File must be 100 MB or smaller');
    }

    const stored = await fileStorageService.savePrivateFile(data, fileName);
    return { ...stored, fileType: extension as AllowedFileType };
};

/**
 * Admin-only moderation action: approve or reject a product.
 * Rejections store the admin's `reason` so the seller can see why it failed.
 */
const setProductApprovalStatus = async (
    id: string,
    status: PRODUCT_STATUS.APPROVED | PRODUCT_STATUS.REJECTED,
    reason?: string,
) => {
    const product = await Product.findByIdAndUpdate(
        id,
        {
            status,
            rejectionReason: status === PRODUCT_STATUS.REJECTED ? reason : undefined,
        },
        { new: true, runValidators: true },
    );

    if (!product) {
        throw new ApiError(404, 'Product not found');
    }

    return product;
};

/** Admin catalog listing across every product status. */
const getAdminProducts = async (query: ProductQuery) => {
    return getProducts(query, { requireApproved: false });
};

export const productService = {
    getProducts,
    getMyProducts,
    getAdminProducts,
    getProductById,
    createProduct,
    updateProduct,
    deleteProduct,
    uploadProductFile,
    setProductApprovalStatus,
};
