import app from './app.js';
import connectDB from './config/db.config.js';
import Env from './config/env.config.js';
import { seedCategories } from './modules/category/category.seed.js';

const PORT = Env.port || 5000;

const startServer = async (): Promise<void> => {
    try {
        // Connect MongoDB
        await connectDB();

        // Ensure default marketplace categories exist for catalog/dropdowns
        await seedCategories();

        // Start Express Server
        const server = app.listen(PORT, () => {
            console.log(`Server is running on port ${PORT}`);
        });

        // Handle unexpected errors
        process.on('unhandledRejection', (error: Error) => {
            console.error('Unhandled Rejection:', error);

            server.close(() => {
                process.exit(1);
            });
        });
    } catch (error) {
        console.error('Failed to start server:', error);
        process.exit(1);
    }
};

startServer();
