import Category from './category.model.js';
import { ApiError } from '../../utils/ApiError.js';
import { slugify } from './category.validation.js';

const getAllCategories = async () => {
    return Category.find().sort({ name: 1 });
};

const createCategory = async (input: {
    name: string;
    slug?: string;
    description?: string;
    image?: string;
}) => {
    const slug = input.slug || slugify(input.name);

    const existing = await Category.findOne({ $or: [{ name: input.name }, { slug }] });
    if (existing) {
        throw new ApiError(409, 'Category with this name or slug already exists');
    }

    return Category.create({ ...input, slug });
};

export const categoryService = { getAllCategories, createCategory };
