// Category Route
import express from 'express';
import { createCategory, getAllCategories, getCategoryById, updateCategory, deleteCategory } from '../controllers/categoriesController';

const router = express.Router();

// POST /api/categories - Create category/categories
router.post('/', createCategory);

// GET /api/categories - Get all categories
router.get('/', getAllCategories);

// GET /api/categories/:id - Get category by id
router.get('/:id', getCategoryById);

// PUT /api/categories/:id - Update category
router.put('/:id', updateCategory);

// DELETE /api/categories/:id - Delete category
router.delete('/:id', deleteCategory);

export const categoryRouter = router;