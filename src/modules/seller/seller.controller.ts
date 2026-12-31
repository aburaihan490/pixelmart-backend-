import { Request, Response } from 'express';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { sellerService } from './seller.service.js';

const apply = async (req: Request, res: Response) => {
    const application = await sellerService.apply(req.user!.userId, req.body);
    return ApiResponse.created(
        res,
        'Seller application submitted successfully',
        application,
    );
};

const getApplication = async (req: Request, res: Response) => {
    const application = await sellerService.getApplication(req.user!.userId);
    return ApiResponse.ok(res, 'Seller application fetched', application);
};

const getAllApplications = async (_req: Request, res: Response) => {
    const applications = await sellerService.getAllApplications();
    return ApiResponse.ok(res, 'Seller applications fetched', applications);
};

const approveApplication = async (req: Request, res: Response) => {
    const application = await sellerService.approveApplication(
        String(req.params.id),
        req.user!.userId,
    );
    return ApiResponse.ok(res, 'Seller application approved', application);
};

const rejectApplication = async (req: Request, res: Response) => {
    const application = await sellerService.rejectApplication(
        String(req.params.id),
        req.user!.userId,
        req.body.reason,
    );
    return ApiResponse.ok(res, 'Seller application rejected', application);
};

export const sellerController = {
    apply,
    getApplication,
    getAllApplications,
    approveApplication,
    rejectApplication,
};
