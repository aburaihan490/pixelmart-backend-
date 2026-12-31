import connectDB from '../config/db.config.js';
import { seedCategories } from '../modules/category/category.seed.js';

const run = async (): Promise<void> => {
    try {
        await connectDB();
        await seedCategories();
        console.log('Default categories seeded successfully');
        process.exit(0);
    } catch (error) {
        console.error('Failed to seed categories:', error);
        process.exit(1);
    }
};

run();
