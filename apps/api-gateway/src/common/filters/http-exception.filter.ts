import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse();
    const req = ctx.getRequest();

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const response = exception.getResponse();
      return res.status(status).json({
        statusCode: status,
        path: req.url,
        error: (response as any)?.message ?? exception.message,
      });
    }

    // Mapeos comunes: timeouts/errores de Kafka
    const message = (exception as any)?.message ?? 'Internal Server Error';
    const isTimeout =
      message?.includes?.('timeout') ||
      (exception as any)?.code === 'ETIMEDOUT';

    const status = isTimeout
      ? HttpStatus.GATEWAY_TIMEOUT
      : HttpStatus.INTERNAL_SERVER_ERROR;
    return res.status(status).json({
      statusCode: status,
      path: req.url,
      error: message,
    });
  }
}
