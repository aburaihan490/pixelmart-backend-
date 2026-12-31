import { Request, Response } from 'express';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { cartService } from './cart.service.js';

const getCart = async (req: Request, res: Response) => {
    const cart = await cartService.getCart(req.user!.userId);
    return ApiResponse.ok(res, 'Cart fetched successfully', cart);
};

const addToCart = async (req: Request, res: Response) => {
    const cart = await cartService.modifyCart(req.user!.userId, req.body);
    return ApiResponse.ok(res, 'Cart updated successfully', cart);
};

export const cartController = { getCart, addToCart };
