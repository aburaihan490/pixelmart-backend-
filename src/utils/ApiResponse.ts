import { Response } from 'express';

export interface ApiResponsePayload<T = unknown> {
    statusCode: number;
    success: boolean;
    message: string;
    data?: T;
}

class ApiResponse {
    static send<T>(
        res: Response,
        statusCode: number,
        message: string,
        data?: T,
    ): Response {
        const payload: ApiResponsePayload<T> = {
            statusCode,
            success: statusCode < 400,
            message,
        };

        if (data !== undefined) {
            payload.data = data;
        }

        return res.status(statusCode).json(payload);
    }

    static ok<T>(res: Response, message: string, data?: T): Response {
        return ApiResponse.send(res, 200, message, data);
    }

    static created<T>(res: Response, message: string, data?: T): Response {
        return ApiResponse.send(res, 201, message, data);
    }

    static noContent(res: Response, message = 'Deleted successfully'): Response {
        return ApiResponse.ok(res, message);
    }
}

export { ApiResponse };
