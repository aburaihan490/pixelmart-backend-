import { Request, Response, NextFunction } from 'express';
import { ROLE } from '../constants/roles.js';
import { ApiError } from '../utils/ApiError.js';

const authorizeRoles = (...roles: ROLE[]) => {
    return (req: Request, _res: Response, next: NextFunction): void => {
        if (!req.user) {
            return next(new ApiError(401, 'Authentication required'));
        }

        if (!roles.includes(req.user.role)) {
            return next(
                new ApiError(403, 'You do not have permission for this action'),
            );
        }

        next();
    };
};

export { authorizeRoles };
