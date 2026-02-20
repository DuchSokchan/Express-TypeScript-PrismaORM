// Controller
import type { Request, Response, NextFunction } from 'express';
import prismaClient from '../index';
import { CategorySchema, CategoriesArraySchema } from '../schemas/schemasValidation';
import { NotFoundException } from '../exceptions/not-found';
import { ErrorCode } from '../exceptions/HttpException';

export const createCategory = async (req: Request, res: Response): Promise<Response> => {
    try {
        // Debug: Log the request body
        console.log('Request body:', req.body);
        
        // Check if request body is empty
        if (!req.body || Object.keys(req.body).length === 0) {
            return res.status(400).json({ 
                message: 'Request body is empty',
                error: 'Please provide category data in the request body'
            });
        }
        
        const isArray = Array.isArray(req.body);
        
        if (isArray) {
            // Handle multiple categories
            const categories = CategoriesArraySchema.parse(req.body);
            const newCategories = await prismaClient.category.createMany({
                data: categories.map(category => ({
                    name: category.name,
                    description: category.description || null,
                    image: category.image || null,
                    parentId: category.parentId || null,
                }))
            });
            return res.json({ message: 'Create categories', count: newCategories.count });
        } else {
            // Handle single category
            const category = CategorySchema.parse(req.body);
            if (!category) {
                return res.status(400).json({ message: 'Invalid category data' });
            }
            
            // Check if category with same name already exists
            const existingCategory = await prismaClient.category.findUnique({
                where: { name: category.name }
            });
            
            if (existingCategory) {
                return res.status(409).json({ message: 'Category with this name already exists' });
            }
            
            const newCategory = await prismaClient.category.create({
                data: {
                    name: category.name,
                    description: category.description || null,
                    image: category.image || null,
                    parentId: category.parentId || null,
                }
            });
            return res.json({ message: 'Create category', category: newCategory });
        }
    } catch (error) {
        console.error('Error creating category:', error);
        
        // Handle Zod validation errors
        if (error instanceof Error && error.name === 'ZodError') {
            return res.status(400).json({ 
                message: 'Validation error', 
                errors: error.message 
            });
        }
        
        // Handle Prisma unique constraint error
        if (error instanceof Error && 'code' in error && error.code === 'P2002') {
            return res.status(409).json({ message: 'Category with this name already exists' });
        }
        
        return res.status(500).json({ message: 'Internal server error' });
    }
};

export const getAllCategories = async (req: Request, res: Response): Promise<Response> => {
    try {
        const categories = await prismaClient.category.findMany({
            include: {
                products: true,
                // children: true,
                parent: true
            }
        });
        return res.json({ message: 'Get categories', categories });
    } catch (error) {
       throw new NotFoundException('Categories not found', ErrorCode.PRODUCT_NOT_FOUND);
    }
};

export const getCategoryById = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const idString = Array.isArray(id) ? (id[0] || '') : id;
        
        if (!idString) {
            throw new NotFoundException('Category ID is required', ErrorCode.PRODUCT_NOT_FOUND_BY_ID);
        }
        
        const categoryId = parseInt(idString);
        
        if (isNaN(categoryId)) {
            throw new NotFoundException('Invalid category ID', ErrorCode.PRODUCT_NOT_FOUND_BY_ID);
        }
        
        const category = await prismaClient.category.findUnique({
            where: {
                id: categoryId
            },
            include: {
                products: true,
                children: true,
                parent: true
            }
        });
        
        if (!category) {
            throw new NotFoundException('Category not found', ErrorCode.PRODUCT_NOT_FOUND_BY_ID);
        }
        
        return res.json({ message: 'Get category by id', category });
    } catch (error) {
        throw error;
    }
};

export const updateCategory = async (req: Request, res: Response): Promise<Response> => {
    try {
        const { id } = req.params;
        
        if (!id) {
            throw new NotFoundException('Category ID is required', ErrorCode.PRODUCT_NOT_FOUND_BY_ID);
        }
        
        const idString = Array.isArray(id) ? (id[0] || '') : id || '';
        const categoryId = parseInt(idString);
        
        if (isNaN(categoryId)) {
            throw new NotFoundException('Invalid category ID', ErrorCode.PRODUCT_NOT_FOUND_BY_ID);
        }
        
        const updateData = req.body;
        
        // Check if category exists first
        const existingCategory = await prismaClient.category.findUnique({
            where: { id: categoryId }
        });
        
        if (!existingCategory) {
            throw new NotFoundException('Category not found', ErrorCode.PRODUCT_NOT_FOUND_BY_ID);
        }

        // If updating name, check for conflicts
        if (updateData.name && updateData.name !== existingCategory.name) {
            const nameConflict = await prismaClient.category.findUnique({
                where: { name: updateData.name }
            });
            
            if (nameConflict) {
                return res.status(409).json({ message: 'Category with this name already exists' });
            }
        }

        const categoryUpdated = await prismaClient.category.update({
            where: {
                id: categoryId
            },
            data: {
                name: updateData.name || existingCategory.name,
                description: updateData.description ?? existingCategory.description,
                image: updateData.image ?? existingCategory.image,
                parentId: updateData.parentId ?? existingCategory.parentId,
            }
        });
        return res.json({ message: 'Update category', category: categoryUpdated });
    } catch (error) {
        console.error('Error updating category:', error);
        
        // Handle Prisma unique constraint error
        if (error instanceof Error && 'code' in error && error.code === 'P2002') {
            return res.status(409).json({ message: 'Category with this name already exists' });
        }
        
        throw error;
    }
};

export const deleteCategory = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        
        if (!id) {
            throw new NotFoundException('Category ID is required', ErrorCode.PRODUCT_NOT_FOUND_BY_ID);
        }
        
        const idString = Array.isArray(id) ? (id[0] || '') : id;
        const categoryId = parseInt(idString);
        
        if (isNaN(categoryId)) {
            throw new NotFoundException('Invalid category ID', ErrorCode.PRODUCT_NOT_FOUND_BY_ID);
        }
        
        // Check if category exists first
        const existingCategory = await prismaClient.category.findUnique({
            where: { id: categoryId }
        });
        
        if (!existingCategory) {
            throw new NotFoundException('Category not found', ErrorCode.PRODUCT_NOT_FOUND_BY_ID);
        }
        
        const categoryDeleted = await prismaClient.category.delete({
            where: {
                id: categoryId
            }
        });
        return res.json({ message: 'Delete category', category: categoryDeleted });
    } catch (error) {
        throw error;
    }
};


