// Main Router
import express from 'express';
import authRouter from './authRoute';
import productsRouter from './productsRoute';
import { categoryRouter } from './categoriesRoute';
import userRouter from './usesRoute';
import cardRouter from './cartRoute';
import orderRouter from './OrderRoute';
const router = express.Router();

// API routes
router.use('/auth', authRouter);
router.use('/products', productsRouter);
router.use('/categories', categoryRouter);
router.use('/users', userRouter);
router.use('/carts', cardRouter);
router.use('/orders', orderRouter);





export default router;
