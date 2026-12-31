import { CorsOptions } from 'cors';
import Env from './env.config.js';

const corsOptions: CorsOptions = {
    origin: Env.frontend_url
        ? Env.frontend_url.split(',').map((origin) => origin.trim())
        : true,
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
};

export default corsOptions;
