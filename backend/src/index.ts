import { app } from './app';
import prisma from './lib/prisma';
import { env } from './config/env';
import { logger } from './lib/logger';

export { app };
export default prisma;

app.listen(env.PORT, () => {
  logger.info(`Server is running at http://localhost:${env.PORT}`);
});
