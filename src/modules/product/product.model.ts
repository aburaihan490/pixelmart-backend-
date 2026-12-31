/**
 * Product Mongoose model.
 *
 * Represents a digital asset listed by a seller (template, UI kit, source code,
 * e-book, etc.). A product starts as `pending` when created by a seller and only
 * becomes publicly visible after an admin approves it. The actual downloadable
 * file is never stored as a public URL: only a private `fileKey` is kept here.
 */
import mongoose, { Schema, Document, Model, Types } from 'mongoose';
import { PRODUCT_STATUS } from '../../constants/status.js';

/** Shape of a Product document as used across the product module and services. */
export interface IProduct extends Document {
    /** Display title shown in catalog, search results and dashboards. */
    name: string;
    /** URL-friendly unique identifier generated from `name`. */
    slug: string;
    /** Owner of the listing (User id, populated as name/email in responses). */
    seller: Types.ObjectId;
    /** Category id (populated as name/slug in responses). */
    category: Types.ObjectId;
    /** Short summary used in catalog cards and search matching. */
    shortDescription: string;
    /** Full product description shown on the detail page. */
    description: string;
    /** Public cover image URL. */
    thumbnail: string;
    /** Additional public preview image URLs. */
    previewImages: string[];
    /** Private storage key used by fileStorageService for authorized downloads. */
    fileKey: string;
    /** Extension/type of the private file (must be in ALLOWED_FILE_TYPES). */
    fileType: string;
    /** Size of the private file in bytes. */
    fileSize: number;
    /** Original (pre-discount) price in BDT. */
    regularPrice: number;
    /** Optional sale price, must be lower than `regularPrice`. */
    discountPrice?: number;
    /** Searchable keywords/tags for the catalog. */
    tags: string[];
    /** Moderation state; only `approved` products appear in the public catalog. */
    status: PRODUCT_STATUS;
    /** Admin-provided explanation shown to the seller when a product is rejected. */
    rejectionReason?: string;
    /** Cached average of approved reviews (0 when unrated). */
    rating: number;
    /** Cached number of verified paid sales; drives `best_selling` sorting. */
    totalSales: number;
    createdAt: Date;
    updatedAt: Date;
}

/** Mongoose schema with field-level validation and query indexes. */
const productSchema = new Schema<IProduct>(
    {
        name: { type: String, required: true, trim: true },
        // Unique lowercase slug prevents duplicate product URLs.
        slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
        // Indexed because seller dashboards and ownership checks query by seller.
        seller: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
        // Indexed because category filtering is a core catalog feature.
        category: { type: Schema.Types.ObjectId, ref: 'Category', required: true, index: true },
        shortDescription: { type: String, required: true, trim: true },
        description: { type: String, required: true },
        thumbnail: { type: String, required: true },
        previewImages: { type: [String], default: [] },
        // Private identifier only — never expose a direct download URL to clients.
        fileKey: { type: String, required: true },
        fileType: { type: String, required: true },
        fileSize: { type: Number, required: true, min: 0 },
        // Indexed for minPrice/maxPrice range filters and price sorting.
        regularPrice: { type: Number, required: true, min: 0 },
        discountPrice: { type: Number, min: 0 },
        tags: { type: [String], default: [] },
        // Indexed because every catalog query filters by approval status.
        status: {
            type: String,
            enum: Object.values(PRODUCT_STATUS),
            default: PRODUCT_STATUS.PENDING,
            index: true,
        },
        rejectionReason: { type: String, trim: true },
        // Indexed for rating filter and highest-rated sorting.
        rating: { type: Number, default: 0, min: 0, max: 5 },
        // Indexed for best_selling sort and trending/home sections.
        totalSales: { type: Number, default: 0, min: 0 },
    },
    // Automatically maintains createdAt / updatedAt timestamps.
    { timestamps: true },
);

// Compound text index supporting case-insensitive search on name, summary and tags.
productSchema.index({ name: 'text', shortDescription: 'text', tags: 'text' });

// Reuse the compiled model in dev/hot-reload to avoid Mongoose OverwriteModelError.
const Product =
    (mongoose.models.Product as Model<IProduct>) ||
    mongoose.model<IProduct>('Product', productSchema);

export default Product;
