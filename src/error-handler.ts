// Error handler to catch and handle errors globally
import type { NextFunction, Request, Response } from "express";
import { HttpException } from "./exceptions/HttpException.js";
import { ErrorCode } from "./exceptions/HttpException.js";
import { InternalException } from "./exceptions/internal-exception.js";
import { ZodError } from "zod";
import { BadRequestException } from "./exceptions/bad-request.js";

export const errorHandler = (method: Function) => {
    return async (req: Request, res: Response, next: NextFunction) => {
        try {
            await method(req, res, next);
        } catch (error: any) {
            let exception: HttpException;
            if (error instanceof HttpException) {
                exception = error;
            } else {
                if(error instanceof ZodError){
                    exception = new BadRequestException('UNPROCESSABLE Entity!', ErrorCode.UNPROCESSABLE_ENTITY);
                }
                else{
                    exception = new InternalException('Something went wrong!', error, ErrorCode.INTERNAL_EXCEPTION);
                }
            }
            next(exception);
        }
    };
};
