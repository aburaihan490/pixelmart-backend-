import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import corsOptions from './config/cors.config.js';
import { apiLimiter } from './middlewares/rateLimit.middleware.js';
import {
    globalErrorHandler,
    notFoundHandler,
} from './middlewares/globalErrorHandler.middleware.js';
import routes from './routes/index.js';

const app = express();

app.use(cors(corsOptions));
app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static('uploads'));
app.use(apiLimiter);

app.get('/', (_req, res) => {
    res.status(200).json({
        success: true,
        message: 'PixelMart Server is running',
    });
});

app.use('/api', routes);

app.use(notFoundHandler);
app.use(globalErrorHandler);

export default app;
