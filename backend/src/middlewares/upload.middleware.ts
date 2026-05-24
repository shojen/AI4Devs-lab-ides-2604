import { Request, Response, NextFunction } from 'express';
import multer from 'multer';
import * as FileType from 'file-type';
import { env } from '../config/env';
import { AppError, UnsupportedMediaError } from '../lib/errors';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.CV_MAX_BYTES },
}).single('cv');

export function cvUploadMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  upload(req, res, async (err) => {
    if (err) return next(err);
    if (!req.file)
      return next(new AppError('CV_MISSING', 'CV file is required', 400));
    try {
      const type = await FileType.fromBuffer(req.file.buffer);
      const ext = req.file.originalname.toLowerCase();
      const isPdf = type?.mime === 'application/pdf' && ext.endsWith('.pdf');
      const isDocx =
        (type?.mime ===
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
          type?.mime === 'application/zip') &&
        ext.endsWith('.docx');
      if (!isPdf && !isDocx) {
        return next(new UnsupportedMediaError('Only PDF and DOCX are allowed'));
      }
      (req as any).cvMimeType = isPdf
        ? 'application/pdf'
        : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
      next();
    } catch (e) {
      next(e);
    }
  });
}
