import { Request, Response } from 'express';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { adminService } from './admin.service.js';

const getDashboard = async (_req: Request, res: Response) => {
    const dashboard = await adminService.getDashboard();
    return ApiResponse.ok(res, 'Dashboard data fetched successfully', dashboard);
};

export const adminController = { getDashboard };
