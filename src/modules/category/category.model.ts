import mongoose, { Schema, Document, Model } from 'mongoose';

export interface ICategory extends Document {
    name: string;
    slug: string;
    description?: string;
    image?: string;
    createdAt: Date;
    updatedAt: Date;
}

const categorySchema = new Schema<ICategory>(
    {
        name: { type: String, required: true, trim: true, unique: true },
        slug: { type: String, required: true, trim: true, unique: true, lowercase: true },
        description: { type: String, trim: true },
        image: { type: String },
    },
    { timestamps: true },
);

const Category =
    (mongoose.models.Category as Model<ICategory>) ||
    mongoose.model<ICategory>('Category', categorySchema);

export default Category;
