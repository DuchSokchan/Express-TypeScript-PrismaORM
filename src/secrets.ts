// dotenv is used to load environment variables from a .env file into process.env
import dotenv from 'dotenv';
dotenv.config({ path: '.env' });
export const PORT = process.env.PORT;
export const JWT_SECRET = process.env.JWT_SECRET;
export const REFRESH_SECRET = process.env.REFRESH_SECRET;
