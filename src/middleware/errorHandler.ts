import type { Request, Response, NextFunction } from 'express';

export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  next: NextFunction
): void {
  console.error('[Server Error]', err);
  res.status(500).json({ error: 'Internal server error.' });
}
