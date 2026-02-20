import { HttpException } from './HttpException.js';
import { ErrorCode } from './HttpException.js';

export class InternalException extends HttpException {
    constructor(message: string, error: any, errorCode: ErrorCode, errors?: any) {
        super(message, errorCode, 500, errors);
    }
}
