// root exception class HttpException Error

export class HttpException extends Error {
  messages: string;
  errorCode: ErrorCode;
  statusCode: number;
  errors: any;

  constructor(message: string, errorCode: ErrorCode, statusCode: number, errors: any = null) {
    super(message);
    this.messages = message;
    this.errorCode = errorCode;
    this.statusCode = statusCode;
    this.errors = errors;
  }
}
export enum ErrorCode {
  // Auth Errors
  USER_ALREADY_EXISTS = 'USER_ALREADY_EXISTS',
  USER_CREATION_FAILED = 'USER_CREATION_FAILED',
  USER_NOT_FOUND = 'USER_NOT_FOUND',
  INCORRECT_PASSWORD = 'INCORRECT_PASSWORD',
  UNAUTHORIZED = 'UNAUTHORIZED',
  TOKEN_EXPIRED = 'TOKEN_EXPIRED',
  
  // Product Errors
  PRODUCT_NOT_FOUND = 'PRODUCT_NOT_FOUND',
  PRODUCT_NOT_FOUND_BY_ID = 'PRODUCT_NOT_FOUND_BY_ID',
  INVALID_PRODUCT_DATA = 'INVALID_PRODUCT_DATA',
  
  // Category Errors
  CATEGORY_NOT_FOUND = 'CATEGORY_NOT_FOUND',
  // CART Error 
  CART_NOT_FOUND = 'CART_NOT_FOUND',
  
  // ORDER Error 
  ORDER_NOT_FOUND = 'ORDER_NOT_FOUND',
  
  // Input Validation Errors
  INVALID_INPUT = 'INVALID_INPUT',
  
  // General Errors
  UNPROCESSABLE_ENTITY = 'UNPROCESSABLE_ENTITY', // Used for Zod validation errors
  INTERNAL_EXCEPTION = 'INTERNAL_EXCEPTION',
  ADDRESS_NOT_FOUND = 'ADDRESS_NOT_FOUND',
  ADDRESS_DOES_NOT_BELONG_TO_USER = 'ADDRESS_DOES_NOT_BELONG_TO_USER',
}