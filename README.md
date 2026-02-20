# E-Commerce API

A comprehensive RESTful e-commerce API built with Node.js, Express, TypeScript, and Prisma.

## Features

- **User Authentication** - JWT-based auth with role-based access control
- **Product Management** - CRUD operations with search and pagination
- **Category Management** - Hierarchical category system
- **Shopping Cart** - Add, update, and remove cart items
- **Order Management** - Complete order lifecycle with status tracking
- **Reviews & Ratings** - Product review system
- **Address Management** - User shipping/billing addresses
- **Payment Processing** - Payment method and transaction management
- **Product Images** - Image upload and management
- **Admin Dashboard** - Admin-only endpoints for management

## Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Language**: TypeScript
- **Database**: MySQL with Prisma ORM
- **Authentication**: JWT (JSON Web Tokens)
- **Validation**: Zod
- **Development**: Nodemon, tsx

## Prerequisites

- Node.js (v18 or higher)
- MySQL database
- npm

## Getting Started

### 1. Clone the repository

```bash
git clone <repository-url>
cd ecommerce
```

### 2. Install dependencies

```bash
npm install
```

### 3. Set up environment variables

Create a `.env` file in the root directory:

```env
DATABASE_URL="mysql://username:password@localhost:3306/ecommerce"
JWT_SECRET="your-super-secret-jwt-key"
JWT_REFRESH_SECRET="your-refresh-token-secret"
```

### 4. Set up the database

```bash
# Generate Prisma client
npx prisma generate

# Run database migrations
npx prisma migrate dev

# (Optional) Seed the database with test data
npm run seed
```

### 5. Start the development server

```bash
npm run dev
```

The API will be available at `http://localhost:3000`

## API Documentation

### Base URL
```
http://localhost:3000/api
```

### Authentication Routes (`/auth`)
- `POST /auth/register` - Register a new user
- `POST /auth/login` - User login
- `GET /auth/users` - Get all users (Admin only)
- `GET /auth/users/:id` - Get user by ID (Admin only)
- `PUT /auth/users/:id` - Update user role (Admin only)
- `DELETE /auth/users/:id` - Delete user (Admin only)

### Product Routes (`/products`)
- `GET /products` - Get all products with pagination
- `GET /products/search` - Search products by name, description, or tag
- `GET /products/:id` - Get product by ID
- `POST /products` - Create product (Admin only)
- `PUT /products/:id` - Update product (Admin only)
- `DELETE /products/:id` - Delete product (Admin only)

### Category Routes (`/categories`)
- `GET /categories` - Get all categories
- `GET /categories/:id` - Get category by ID
- `POST /categories` - Create category (Admin only)
- `PUT /categories/:id` - Update category (Admin only)
- `DELETE /categories/:id` - Delete category (Admin only)

### Cart Routes (`/cart`)
- `GET /cart` - Get user's cart
- `POST /cart` - Add items to cart
- `PUT /cart/:id` - Update cart item quantity
- `DELETE /cart/:id` - Remove item from cart
- `DELETE /cart` - Clear entire cart

### Order Routes (`/orders`)
- `GET /orders` - Get all orders (Admin) or user's orders
- `GET /orders/:id` - Get order by ID
- `POST /orders` - Create new order
- `PUT /orders/:id` - Update order status (Admin only)
- `DELETE /orders/:id` - Cancel order

## Authentication

### Public Routes
- `POST /auth/register`
- `POST /auth/login`
- `GET /products`
- `GET /products/:id`
- `GET /products/search`
- `GET /categories`
- `GET /categories/:id`

### Protected Routes
All other routes require authentication via JWT token:

```bash
Authorization: Bearer <your-jwt-token>
```

### User Roles
- **USER** - Standard user access
- **ADMIN** - Full administrative access
- **OWNER** - System owner access

## Request Examples

### User Registration
```json
POST /api/auth/register
{
  "username": "johndoe",
  "email": "john@example.com",
  "password": "securePassword123"
}
```

### Product Creation (Admin)
```json
POST /api/products
{
  "name": "Laptop",
  "description": "High-performance laptop with 16GB RAM",
  "tag": "electronics",
  "price": 999.99,
  "stock": 50,
  "categoryId": 1
}
```

### Product Search
```bash
GET /api/products/search?q=laptop&page=1&limit=10
```

### Add to Cart
```json
POST /api/cart
{
  "productId": 1,
  "quantity": 2
}
```

### Create Order
```json
POST /api/orders
{
  "address": "123 Main St, City, Country",
  "items": [
    {
      "productId": 1,
      "quantity": 2
    }
  ]
}
```

## Pagination

List endpoints support pagination:

```bash
GET /api/products?page=1&limit=10
```

Response includes pagination metadata:
```json
{
  "products": [...],
  "page": 1,
  "limit": 10,
  "offset": 0,
  "count": 150
}
```

## Search & Filtering

### Product Search
Search across name, description, and tag fields:
```bash
GET /api/products/search?q=electronics
```

### Filtering
Some endpoints support filtering:
```bash
GET /api/orders?status=PENDING
GET /api/reviews?productId=1
```

## Error Handling

All endpoints return consistent error responses:

```json
{
  "message": "Error description",
  "errorCode": "ERROR_CODE",
  "statusCode": 400,
  "errors": []
}
```

### Common Error Codes
- `UNAUTHORIZED` - User not authenticated or not authorized
- `NOT_FOUND` - Resource not found
- `BAD_REQUEST` - Invalid request data
- `PRODUCT_NOT_FOUND_BY_ID` - Product not found
- `USER_NOT_FOUND` - User not found
- `INTERNAL_EXCEPTION` - Server error

## Database Schema

The application uses Prisma with MySQL. Key models include:

- **User** - User accounts with roles
- **Product** - Product information with full-text search
- **Category** - Hierarchical categories
- **CartItem** - Shopping cart items
- **Order** - Order management
- **OrderProduct** - Order items
- **OrderEvent** - Order status tracking
- **Address** - User addresses

## Development

### Available Scripts

```bash
npm run dev      # Start development server with hot reload
npm run build    # Build for production
npm start        # Start production server
npm run test     # Run tests (when implemented)
```

### Project Structure

```
src/
├── controllers/     # Route controllers
├── middlewares/     # Express middlewares
├── exceptions/      # Custom exceptions
├── routes/         # API routes
├── index.ts        # Application entry point
└── secrets.ts      # Configuration constants

prisma/
├── schema.prisma   # Database schema
└── migrations/     # Database migrations
```

## License

This project is licensed under the ISC License.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## Support

For support and questions, please open an issue in the repository.
