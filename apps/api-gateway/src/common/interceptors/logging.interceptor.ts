import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, tap } from 'rxjs';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  intercept(ctx: ExecutionContext, next: CallHandler): Observable<any> {
    const req = ctx.switchToHttp().getRequest();
    const start = Date.now();
    const { method, originalUrl } = req;
    console.log(`[http] ⟶ ${method} ${originalUrl}`);
    return next.handle().pipe(
      tap(() => {
        const ms = Date.now() - start;
        console.log(`[http] ⟵ ${method} ${originalUrl} (${ms}ms)`);
      }),
    );
  }
}
