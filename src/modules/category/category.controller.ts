import { Request, Response } from 'express';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { categoryService } from './category.service.js';

const getAllCategories = async (_req: Request, res: Response) => {
    const categories = await categoryService.getAllCategories();
    return ApiResponse.ok(res, 'Categories fetched successfully', categories);
};

const createCategory = async (req: Request, res: Response) => {
    const category = await categoryService.createCategory(req.body);
    return ApiResponse.created(res, 'Category created successfully', category);
};

export const categoryController = { getAllCategories, createCategory };
