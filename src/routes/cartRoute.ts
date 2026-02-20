// route for card
import express from 'express';
import { getCartController, deleteCartController, changeQuantity, addItemToCart } from '../controllers/cartController';
import authMiddleware from '../middlewares/authMiddleware';
import { errorHandler } from '../error-handler';

const router = express.Router();

router.post('/', [authMiddleware], errorHandler(addItemToCart));
router.get('/', [authMiddleware], errorHandler(getCartController));
router.put('/:id/quantity', [authMiddleware], errorHandler(changeQuantity));
router.delete('/:id', [authMiddleware], errorHandler(deleteCartController));

export default router;