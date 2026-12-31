/**
 * Product HTTP controllers.
 *
 * Each handler is wrapped with `catchAsync` in the route layer, uses data
 * already validated by Zod and authenticated/authorized by middlewares, and
 * returns a consistent `ApiResponse`. Identity (`req.user`) always comes from
 * the verified JWT — never from the request body or query string.
 */
import { Request, Response } from 'express';
import { ApiError } from '../../utils/ApiError.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { ROLE } from '../../constants/roles.js';
import { PRODUCT_STATUS } from '../../constants/status.js';
import { ProductQuery, productService } from './product.service.js';

/**
 * Decide whether a caller may see non-approved products on GET /api/products.
 *
 * - Admins: yes, across all sellers and all statuses.
 * - Sellers: only when the `seller` filter matches their own verified user id,
 *   so their "My Products" page shows pending/rejected/archived listings while
 *   other sellers' private drafts stay hidden.
 * - Guests and buyers: never (public catalog is approved-only).
 */
const canViewAllStatuses = (req: Request, query: ProductQuery): boolean => {
    const role = req.user?.role;
    if (role === ROLE.ADMIN) return true;

    return (
        role === ROLE.SELLER &&
        Boolean(query.seller) &&
        String(query.seller) === String(req.user?.userId)
    );
};

/**
 * GET /api/products — public catalog with search, filters, sorting, pagination.
 * Uses optional authentication so a signed-in seller requesting their own
 * `seller=<id>` gets all statuses, while guests/buyers always get approved only.
 */
const getProducts = async (req: Request, res: Response) => {
    const query = req.query as unknown as ProductQuery;
    const allowAllStatuses = canViewAllStatuses(req, query);

    const result = await productService.getProducts(
        {
            ...query,
            // Non-privileged callers cannot widen the result via ?status=...
            status: allowAllStatuses ? query.status : PRODUCT_STATUS.APPROVED,
        },
        { requireApproved: !allowAllStatuses },
    );
    return ApiResponse.ok(res, 'Products fetched successfully', result);
};

/**
 * GET /api/products/mine — seller's own listings across all statuses
 * (pending, approved, rejected, archived). `seller` is derived from the JWT.
 */
const getMyProducts = async (req: Request, res: Response) => {
    const query = req.query as unknown as ProductQuery;
    const result = await productService.getMyProducts(
        String(req.user!.userId),
        query,
    );
    return ApiResponse.ok(res, 'Products fetched successfully', result);
};

/** GET /api/products/:id — full details of a single product. */
const getProductById = async (req: Request, res: Response) => {
    const product = await productService.getProductById(String(req.params.id));
    return ApiResponse.ok(res, 'Product fetched successfully', product);
};

/** POST /api/products — seller/admin creates a product (seller -> pending). */
const createProduct = async (req: Request, res: Response) => {
    const product = await productService.createProduct(
        String(req.user!.userId),
        req.user!.role as ROLE,
        req.body,
    );
    return ApiResponse.created(res, 'Product created successfully', product);
};

/** PATCH /api/products/:id — owner/admin updates a product; seller edit -> pending. */
const updateProduct = async (req: Request, res: Response) => {
    const product = await productService.updateProduct(
        String(req.params.id),
        req.user!.role as ROLE,
        req.body,
    );
    return ApiResponse.ok(res, 'Product updated successfully', product);
};

/** DELETE /api/products/:id — owner/admin deletes a product and its private file. */
const deleteProduct = async (req: Request, res: Response) => {
    await productService.deleteProduct(String(req.params.id));
    return ApiResponse.ok(res, 'Product deleted successfully');
};

/** POST /api/products/upload — store the binary product file in private storage. */
const uploadProductFile = async (req: Request, res: Response) => {
    if (!Buffer.isBuffer(req.body)) {
        throw new ApiError(400, 'Binary file body is required');
    }
    const fileName = String(req.query.fileName || 'product-file');
    const result = await productService.uploadProductFile(fileName, req.body);
    return ApiResponse.created(res, 'File uploaded to private storage', result);
};

/** GET /api/admin/products — admin listing of products in any status. */
const getAdminProducts = async (req: Request, res: Response) => {
    const result = await productService.getAdminProducts(
        req.query as unknown as ProductQuery,
    );
    return ApiResponse.ok(res, 'Products fetched successfully', result);
};

/** PATCH /api/admin/products/:id/approve — admin publishes a pending product. */
const approveProduct = async (req: Request, res: Response) => {
    const product = await productService.setProductApprovalStatus(
        String(req.params.id),
        PRODUCT_STATUS.APPROVED,
    );
    return ApiResponse.ok(res, 'Product approved successfully', product);
};

/** PATCH /api/admin/products/:id/reject — admin rejects with a required reason. */
const rejectProduct = async (req: Request, res: Response) => {
    const product = await productService.setProductApprovalStatus(
        String(req.params.id),
        PRODUCT_STATUS.REJECTED,
        req.body?.reason,
    );
    return ApiResponse.ok(res, 'Product rejected successfully', product);
};

export const productController = {
    getProducts,
    getMyProducts,
    getAdminProducts,
    getProductById,
    createProduct,
    updateProduct,
    deleteProduct,
    uploadProductFile,
    approveProduct,
    rejectProduct,
};
