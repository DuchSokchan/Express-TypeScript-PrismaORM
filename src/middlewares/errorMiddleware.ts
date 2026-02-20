// Error middleware to handle errors globally
export const errorMiddleware = (error: any, req: any, res: any, next: any) => {
    if (!error.statusCode) {
        return res.status(500).json({
            message: 'Internal Server Error',
            errorCode: 'INTERNAL_SERVER_ERROR',
            errors: error.errors
        });
    }

    res.status(error.statusCode).json({
        message: error.message ,
        errorCode: error.errorCode,
        errors: error.errors
    });
}
