import { HttpException } from './HttpException.js';
import { ErrorCode } from './HttpException.js';

export class UnauthorizedException extends HttpException {
    constructor(message: string, errorCode: ErrorCode, errors?: any) {
        super(message, errorCode, 401, errors);
    }
}
