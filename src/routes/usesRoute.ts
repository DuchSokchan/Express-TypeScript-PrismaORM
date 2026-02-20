import express from 'express';
import { createAddressController, getUserAddressesController, getAddressByIdController, updateAddressController, updateUserDefaultsController, deleteAddressController, listUsers, updateUserChangeRole, getUserById } from '../controllers/usersController';
import authMiddleware from '../middlewares/authMiddleware.js';

const router = express.Router();

router.post('/address', [authMiddleware], createAddressController);
router.get('/address', [authMiddleware], getUserAddressesController);
router.get('/address/:id', [authMiddleware], getAddressByIdController);
router.put('/address/:id', [authMiddleware], updateAddressController);
router.put('/defaults', [authMiddleware], updateUserDefaultsController);
router.put('/:id/:role', [authMiddleware], updateUserChangeRole);
router.delete('/:userId/address/:id', [authMiddleware], deleteAddressController);
router.delete('/address/:id', [authMiddleware], deleteAddressController);

// List Users
router.get('/', [authMiddleware], listUsers);
router.get('/:id', [authMiddleware], getUserById);

export default router;