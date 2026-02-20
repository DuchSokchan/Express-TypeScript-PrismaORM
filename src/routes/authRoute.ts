// Route 
import express from 'express';
import type { Router } from 'express';
import { login, refreshToken, signup } from '../controllers/authController';
import { errorHandler } from '../error-handler';

const authRouter: Router = express.Router();

// Define your authentication routes here
authRouter.post('/signup', errorHandler(signup));
authRouter.post('/login', errorHandler(login));
authRouter.post('/refresh', errorHandler(refreshToken));

export default authRouter;
