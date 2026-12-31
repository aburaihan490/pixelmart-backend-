import { Request, Response } from 'express';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { userService } from './user.service.js';

const getMe = async (req: Request, res: Response) => {
    const user = await userService.getMe(req.user!.userId);
    return ApiResponse.ok(res, 'User fetched successfully', user);
};

const updateMe = async (req: Request, res: Response) => {
    const user = await userService.updateMe(req.user!.userId, req.body);
    return ApiResponse.ok(res, 'Profile updated successfully', user);
};

const getAllUsers = async (_req: Request, res: Response) => {
    const users = await userService.getAllUsers();
    return ApiResponse.ok(res, 'Users fetched successfully', users);
};

const updateUserRole = async (req: Request, res: Response) => {
    const user = await userService.updateUserRole(String(req.params.id), req.body.role);
    return ApiResponse.ok(res, 'User role updated successfully', user);
};

const blockUser = async (req: Request, res: Response) => {
    const user = await userService.blockUser(String(req.params.id));
    return ApiResponse.ok(res, 'User blocked successfully', user);
};

const unblockUser = async (req: Request, res: Response) => {
    const user = await userService.unblockUser(String(req.params.id));
    return ApiResponse.ok(res, 'User unblocked successfully', user);
};

export const userController = {
    getMe,
    updateMe,
    getAllUsers,
    updateUserRole,
    blockUser,
    unblockUser,
};
