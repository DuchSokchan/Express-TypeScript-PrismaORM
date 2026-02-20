// Controller
import type { Request, Response } from 'express';
import prismaClient from '../index';
import { ProductSchema, ProductsArraySchema } from '../schemas/schemasValidation';
import { NotFoundException, UnauthorizedException } from '../exceptions';
import { ErrorCode } from '../exceptions/HttpException';

export const createProducts = async (req: Request, res: Response): Promise<Response> => {
    try {
        const userId = req.user?.id;
        const userRole = req.user?.role;
        
        if (!userId) {
            throw new UnauthorizedException('User not authenticated', ErrorCode.UNAUTHORIZED);
        }

        // Check if user is admin for product creation
        if (userRole !== 'ADMIN' && userRole !== 'OWNER') {
            throw new UnauthorizedException('Admin access required', ErrorCode.UNAUTHORIZED);
        }

        // Validate request body
        if (!req.body || (Array.isArray(req.body) && req.body.length === 0)) {
            throw new NotFoundException('Request body is required', ErrorCode.INVALID_INPUT);
        }

        const isArray = Array.isArray(req.body);
        
        if (isArray) {
            // Handle multiple products
            const products = ProductsArraySchema.parse(req.body);
            
            // Validate all categoryIds exist before creating products
            const categoryIds = products.map(p => p.categoryId).filter(id => id != null);
            if (categoryIds.length > 0) {
                const existingCategories = await prismaClient.category.findMany({
                    where: { id: { in: categoryIds as number[] } }
                });
                
                if (existingCategories.length !== categoryIds.length) {
                    throw new NotFoundException('One or more categories not found', ErrorCode.CATEGORY_NOT_FOUND);
                }
            }
            
            const newProducts = await prismaClient.product.createMany({
                data: products.map(product => ({
                    name: product.name,
                    description: product.description,
                    tag: product.tag || '',
                    price: product.price,
                    stock: product.stock || 0,
                    categoryId: product.categoryId || null
                }))
            });
            return res.json({ message: 'Create products', count: newProducts.count });
        } else {
            // Handle single product
            const product = ProductSchema.parse(req.body);
            
            // Validate categoryId exists if provided
            if (product.categoryId) {
                const existingCategory = await prismaClient.category.findUnique({
                    where: { id: product.categoryId }
                });
                
                if (!existingCategory) {
                    throw new NotFoundException('Category not found', ErrorCode.CATEGORY_NOT_FOUND);
                }
            }
            
            const newProduct = await prismaClient.product.create({
                data: {
                    name: product.name,
                    description: product.description,
                    tag: product.tag || '',
                    price: product.price,
                    stock: product.stock || 0,
                    categoryId: product.categoryId || null
                }
            });
            return res.json({ message: 'Create product', product: newProduct });
        }
    } catch (error) {
        console.error('Error creating products:', error);
        return res.status(500).json({ 
            message: 'Internal server error',
            error: error instanceof Error ? error.message : 'Unknown error'
        });
    }
};

export const getAllProductsList = async (req: Request, res: Response): Promise<Response> => {
    try {
        const pages = +(req.query.page || '1');
        const limit = +(req.query.limit || '5');
        // Ensure we have a valid number, otherwise default to 5
        // const limitNum = Math.min(Number(req.query.limit) || 5, 100);

        // using skip and take skip for pagination
        const skip = (pages - 1) * limit;
        
        // Get total count for pagination
        const count = await prismaClient.product.count();
        
        const products = await prismaClient.product.findMany({
            skip,
            take: limit,
            include: {
                category: {
                    select: { id: true, name: true }
                },
                _count: {
                    select: {
                        cartItems: true
                    }
                }
            },
            orderBy: { createdAt: 'desc' }
        });
        return res.json({ message: 'Get products', pages, limit, count, products });
    } catch (error) {
        console.error('Error getting products:', error);
        return res.status(500).json({ message: 'Error retrieving products' });
    }
};

export const getProductById = async (req: Request, res: Response): Promise<Response> => {
    try {
        const { id } = req.params;
        const idString = Array.isArray(id) ? (id[0] || '') : id || '';
        
        if (!idString) {
            throw new NotFoundException('Product ID is required', ErrorCode.PRODUCT_NOT_FOUND_BY_ID);
        }
        
        
        const productId = parseInt(idString);
        
        if (isNaN(productId)) {
            throw new NotFoundException('Invalid product ID', ErrorCode.PRODUCT_NOT_FOUND_BY_ID);
        }
        
        const product = await prismaClient.product.findUnique({
            where: {
                id: productId
            },
            include: {
                category: {
                    select: { id: true, name: true, description: true }
                },
            }
        });
        
        if (!product) {
            throw new NotFoundException('Product not found', ErrorCode.PRODUCT_NOT_FOUND_BY_ID);
        }
        
        return res.json({ message: 'Get product by id', product });
    } catch (error) {
        console.error('Error getting product by ID:', error);
        return res.status(500).json({ message: 'Error retrieving product' });
    }
};

export const updateProduct = async (req: Request, res: Response): Promise<Response> => {
    try {
        const { id } = req.params;
        const userId = req.user?.id;
        const userRole = req.user?.role;
        
        if (!id) {
            throw new NotFoundException('Product ID is required', ErrorCode.PRODUCT_NOT_FOUND_BY_ID );
        }
        
        const idString = Array.isArray(id) ? (id[0] || '') : id || '';
        const productId = parseInt(idString);
        
        if (isNaN(productId)) {
            throw new NotFoundException('Invalid product ID', ErrorCode.PRODUCT_NOT_FOUND_BY_ID);
        }
        
        // Check if user is admin for product updates
        if (userRole !== 'ADMIN' && userRole !== 'OWNER') {
            throw new UnauthorizedException('Admin access required', ErrorCode.UNAUTHORIZED);
        }
        
        const product = ProductSchema.parse(req.body);
        
        // Check if product exists first
        const existingProduct = await prismaClient.product.findUnique({
            where: { id: productId }
        });
        
        if (!existingProduct) {
            throw new NotFoundException('Product not found', ErrorCode.PRODUCT_NOT_FOUND_BY_ID);
        }

        const productUpdated = await prismaClient.product.update({
            where: {
                id: productId
            },
            data: {
                name: product.name,
                description: product.description,
                tag: product.tag || existingProduct.tag,
                price: product.price,
                stock: product.stock || existingProduct.stock,
                categoryId: product.categoryId || existingProduct.categoryId
            }
        });
        return res.json({ message: 'Update product', product: productUpdated });
    } catch (error) {
        console.error('Error updating product:', error);
        return res.status(500).json({ message: 'Error updating product' });
    }
};

// Admin only function to update stock
export const updateStock = async (req: Request, res: Response): Promise<Response> => {
    try {
        const { id } = req.params;
        const { stock } = req.body;
        const userRole = req.user?.role;
        
        if (!id) {
            throw new NotFoundException('Product ID is required', ErrorCode.PRODUCT_NOT_FOUND_BY_ID);
        }
        
        // Only admins can update stock
        if (userRole !== 'ADMIN' && userRole !== 'OWNER') {
            throw new UnauthorizedException('Admin access required', ErrorCode.UNAUTHORIZED);
        }
        
        const idString = Array.isArray(id) ? (id[0] || '') : id || '';
        const productId = parseInt(idString);
        
        if (isNaN(productId)) {
            throw new NotFoundException('Invalid product ID', ErrorCode.PRODUCT_NOT_FOUND_BY_ID);
        }
        
        if (typeof stock !== 'number' || stock < 0) {
            throw new NotFoundException('Valid stock quantity is required', ErrorCode.INVALID_INPUT);
        }
        
        // Check if product exists
        const existingProduct = await prismaClient.product.findUnique({
            where: { id: productId }
        });
        
        if (!existingProduct) {
            throw new NotFoundException('Product not found', ErrorCode.PRODUCT_NOT_FOUND_BY_ID);
        }
        
        const updatedProduct = await prismaClient.product.update({
            where: { id: productId },
            data: { stock }
        });
        
        return res.json({ 
            message: 'Stock updated successfully', 
            product: updatedProduct 
        });
    } catch (error) {
        console.error('Error updating stock:', error);
        throw error;
    }
};

export const deleteProduct = async (req: Request, res: Response): Promise<Response> => {
    try {
        const { id } = req.params;
        
        if (!id) {
            throw new NotFoundException('Product ID is required', ErrorCode.PRODUCT_NOT_FOUND_BY_ID);
        }
        
        const idString = Array.isArray(id) ? (id[0] || '') : id || '';
        const productId = parseInt(idString);
        
        if (isNaN(productId)) {
            throw new NotFoundException('Invalid product ID', ErrorCode.PRODUCT_NOT_FOUND_BY_ID);
        }
        
        // Check if product exists first
        const existingProduct = await prismaClient.product.findUnique({
            where: { id: productId }
        });
        
        if (!existingProduct) {
            throw new NotFoundException('Product not found', ErrorCode.PRODUCT_NOT_FOUND_BY_ID);
        }
        
        const productDeleted = await prismaClient.product.delete({
            where: {
                id: productId
            }
        });
        return res.json({ message: 'Delete product', product: productDeleted });
    } catch (error) {
        console.error('Error deleting product:', error);
        return res.status(500).json({ message: 'Error deleting product' });
    }
};


// Search Products
export const searchProducts = async (req: Request, res: Response) => {

    // Implement pagination
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const offset = (page - 1) * limit;
    
    const products = await prismaClient.product.findMany({
        where: {
            OR: [
                {
                    name: {
                        contains: req.query.q as string
                    }
                },
                {
                    description: {
                        contains: req.query.q as string
                    }
                },
                {
                    tag: {
                        contains: req.query.q as string
                    }
                }
            ]
        },
        take: limit,
        skip: offset
    });
    
    return res.json({ products, page, limit, offset });
};


