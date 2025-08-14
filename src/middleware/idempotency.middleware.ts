import { Injectable, NestMiddleware, BadRequestException } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

@Injectable()
export class IdempotencyMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    const idempotencyKey = req.headers['idempotency-key'];
    
    if (idempotencyKey && typeof idempotencyKey !== 'string') {
      throw new BadRequestException('Idempotency-Key must be a string');
    }
    
    next();
  }
}