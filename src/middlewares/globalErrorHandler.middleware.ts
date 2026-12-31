import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { ZodError } from 'zod';
import Env from '../config/env.config.js';
import { ApiError } from '../utils/ApiError.js';

interface ErrorType extends Error {
    statusCode?: number;
    status?: number | string;
    isOperationalError?: boolean;
    data?: unknown;
}

const notFoundHandler = (req: Request, res: Response): Response => {
    return res.status(404).json({
        statusCode: 404,
        success: false,
        message: `Route not found: ${req.method} ${req.originalUrl}`,
    });
};

const normalizeError = (error: ErrorType): ErrorType => {
    if (error instanceof ZodError) {
        return new ApiError(
            400,
            error.issues
                .map((i) => `${i.path.join('.') || 'field'}: ${i.message}`)
                .join('; '),
        );
    }

    if (error instanceof mongoose.Error.ValidationError) {
        return new ApiError(400, error.message);
    }

    if (error instanceof mongoose.Error.CastError) {
        return new ApiError(400, `Invalid value for ${error.path}`);
    }

    if (error.name === 'MongoServerError' && (error as { code?: number }).code === 11000) {
        return new ApiError(409, 'Duplicate value for a unique field');
    }

    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
        return new ApiError(401, 'Invalid or expired token');
    }

    if (error.status === 413 || error.statusCode === 413) {
        return new ApiError(413, 'File must be 100 MB or smaller');
    }

    return error;
};

const developmentError = (error: ErrorType, res: Response): Response => {
    const statusCode = error.statusCode || 500;

    return res.status(statusCode).json({
        success: false,
        statusCode,
        message: error.message || 'Internal server error',
        status: error.status,
        isOperationalError: error.isOperationalError,
        data: error.data,
        errorTraceStack: error.stack,
    });
};

const productionError = (error: ErrorType, res: Response): Response => {
    const statusCode = error.statusCode || 500;

    if (error.isOperationalError) {
        return res.status(statusCode).json({
            success: false,
            statusCode,
            message: error.message,
        });
    }

    return res.status(500).json({
        success: false,
        statusCode: 500,
        message: 'Server Failed Try Again',
    });
};

export const globalErrorHandler = (
    error: ErrorType,
    _req: Request,
    res: Response,
    _next: NextFunction,
): Response => {
    const normalized = normalizeError(error);

    if (Env.node_env === 'development') {
        return developmentError(normalized, res);
    }

    return productionError(normalized, res);
};

export { notFoundHandler };
