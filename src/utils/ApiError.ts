class ApiError extends Error {
    statusCode: number;
    status: string;
    isOperationalError: boolean;
    data: null;

    constructor(
        statusCode: number,
        message: string = 'Error Occured Try Again',
    ) {
        super(message);

        this.name = 'ApiError';
        this.message = message;

        this.statusCode = statusCode;

        this.status =
            statusCode >= 400 && statusCode < 500
                ? 'client Error'
                : 'server Error';

        this.isOperationalError =
            statusCode >= 400 && statusCode < 500 ? true : false;

        this.data = null;

        Error.captureStackTrace?.(this, ApiError);

        Object.setPrototypeOf(this, ApiError.prototype);
    }
}

export { ApiError };
