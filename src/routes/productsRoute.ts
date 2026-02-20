// products route
import express from 'express';
import { createProducts, deleteProduct, getAllProductsList, getProductById, searchProducts, updateProduct } from '../controllers/productsController.js';

import { errorHandler } from '../error-handler.js';
import authMiddleware from '../middlewares/authMiddleware.js';
import { adminMiddleware } from '../middlewares/adminMiddleware.js';

const router = express.Router();

router.post('/', [authMiddleware, adminMiddleware], errorHandler(createProducts));
router.get('/', [authMiddleware, adminMiddleware], errorHandler(getAllProductsList));
router.get('/search', [authMiddleware], errorHandler(searchProducts));
router.get('/:id', [authMiddleware, adminMiddleware], errorHandler(getProductById));
router.put('/:id', [authMiddleware, adminMiddleware], errorHandler(updateProduct));
router.delete('/:id', [authMiddleware, adminMiddleware], errorHandler(deleteProduct));

export default router;