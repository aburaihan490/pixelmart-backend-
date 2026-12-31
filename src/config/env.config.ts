import dotenv from 'dotenv';
import path from 'path';
dotenv.config({
    path: path.join(process.cwd(), '.env'),
});

function get_env(name: string) {
    const value = process.env[name];
    if (!value) {
        console.log(`Missing env variable: ${name}`);
    }
    return value;
}

const Env = {
    port: get_env('PORT'),
    node_env: get_env('NODE_ENV'),
    db_connect: get_env('DATABASE_URL'),
    jwt_secret: get_env('JWT_SECRET'),
    frontend_url: get_env('FRONTEND_URL'),
    better_auth_secret: get_env('BETTER_AUTH_SECRET'),
    better_auth_url: get_env('BETTER_AUTH_URL'),
    sslcommerz_store_id: get_env('SSLCOMMERZ_STORE_ID'),
    sslcommerz_store_password: get_env('SSLCOMMERZ_STORE_PASSWORD'),
    sslcommerz_is_live: get_env('SSLCOMMERZ_IS_LIVE'),
    backend_url: get_env('BACKEND_URL'),
    ai_api_key: get_env('AI_API_KEY'),
};

export default Env;
