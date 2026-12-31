import mongoose from 'mongoose';
import Env from './env.config.js';

const database = `${Env.db_connect}/pixlmart`;

interface MongooseCache {
    conn: typeof mongoose | null;
    promise: Promise<typeof mongoose> | null;
}

declare global {
    var mongooseCache: MongooseCache | undefined;
}

const cached: MongooseCache = global.mongooseCache || {
    conn: null,
    promise: null,
};

global.mongooseCache = cached;

const connectDB = async (): Promise<typeof mongoose> => {
    if (cached.conn) {
        console.log('Using Cached MongoDB Connection');
        return cached.conn;
    }

    if (!cached.promise) {
        cached.promise = mongoose.connect(database);
    }

    try {
        cached.conn = await cached.promise;

        console.log('MongoDB Connected Successfully');

        return cached.conn;
    } catch (error) {
        cached.promise = null;

        console.error('MongoDB Connection Failed:', error);

        throw error;
    }
};

export default connectDB;
