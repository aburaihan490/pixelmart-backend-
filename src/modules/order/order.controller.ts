import { Request, Response } from 'express';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { ListQuery, orderService } from './order.service.js';

const createOrder = async (req: Request, res: Response) => {
    const order = await orderService.createOrder(req.user!.userId);
    return ApiResponse.created(res, 'Order created successfully', order);
};

const getMyOrders = async (req: Request, res: Response) => {
    const result = await orderService.getMyOrders(req.user!.userId, (req.query as unknown as ListQuery));
    return ApiResponse.ok(res, 'Orders fetched successfully', result);
};

const getAllOrders = async (req: Request, res: Response) => {
    const result = await orderService.getAllOrders((req.query as unknown as ListQuery));
    return ApiResponse.ok(res, 'Orders fetched successfully', result);
};

export const orderController = { createOrder, getMyOrders, getAllOrders };
