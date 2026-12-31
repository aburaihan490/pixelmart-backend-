import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';
import { ApiError } from '../utils/ApiError.js';

interface ValidationSchemas {
    body?: ZodSchema;
    query?: ZodSchema;
    params?: ZodSchema;
}

const formatZodError = (error: ZodError): string => {
    return error.issues
        .map((issue) => `${issue.path.join('.') || 'field'}: ${issue.message}`)
        .join('; ');
};

const validateRequest = (schemas: ValidationSchemas) => {
    return (req: Request, _res: Response, next: NextFunction): void => {
        try {
            if (schemas.body) {
                req.body = schemas.body.parse(req.body);
            }
            if (schemas.query) {
                Object.assign(req.query, schemas.query.parse(req.query));
            }
            if (schemas.params) {
                Object.assign(req.params, schemas.params.parse(req.params));
            }
            next();
        } catch (error) {
            if (error instanceof ZodError) {
                return next(new ApiError(400, formatZodError(error)));
            }
            next(error);
        }
    };
};

export { validateRequest };
