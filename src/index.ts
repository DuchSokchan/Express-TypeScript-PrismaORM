
// index.ts
import type{ Express } from 'express';
import express from 'express';
import { PORT } from './secrets';
import rootRouter from './routes/index';
import { errorMiddleware } from './middlewares/errorMiddleware';

import { PrismaClient } from '@prisma/client';

declare global {
  var __prisma: PrismaClient | undefined;
}

const prismaClient = new PrismaClient({
  log: ['query', 'error', 'warn']
}).$extends({
  result: {
    address: {
      formattedAddress: {
        formattedAddress: { lineOne: true, lineTwo: true, city: true, country: true, pinCode: true },
        compute(addr) {
          return `${addr.lineOne}, ${addr.lineTwo}, ${addr.city}, ${addr.country}-${addr.pinCode}`;
        }
      }
    }
  }
});

export default prismaClient;


const app: Express = express();

// Middleware to parse JSON bodies
app.use(express.json());

// API routes from rootRouter
app.use('/api', rootRouter);

// Use error middleware
app.use(errorMiddleware);

// Start server
app.listen(PORT, () => {
    console.log(`🚀 Server ready at http://localhost:${PORT}`);
});
