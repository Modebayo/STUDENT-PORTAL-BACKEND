import app from './app.js';
import env from './config/env.js';
import logger from './config/logger.js';
import { createPool } from './config/database.js';

async function start() {
  try {
    await createPool();
    logger.info('Database connected successfully');

    app.listen(env.PORT, () => {
      logger.info(`Server running on port ${env.PORT} in ${env.NODE_ENV} mode`);
      console.log(`\n  Server: http://localhost:${env.PORT}`);
      console.log(`  Health: http://localhost:${env.PORT}/api/health\n`);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
}

start();
