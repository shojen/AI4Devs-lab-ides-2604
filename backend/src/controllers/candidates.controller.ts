import { Request, Response, NextFunction } from 'express';
import { CandidatesService } from '../services/candidates.service';
import {
  candidateCreateSchema,
  listQuerySchema,
  uuidParamSchema,
} from '../schemas/candidate.schema';
import { ValidationError } from '../lib/errors';

export class CandidatesController {
  constructor(private readonly svc: CandidatesService) {}

  create = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const raw = (req.body as any)?.candidate;
      let parsed: unknown;
      try {
        parsed = JSON.parse(raw);
      } catch {
        return next(
          new ValidationError('Field "candidate" must be valid JSON'),
        );
      }
      const input = candidateCreateSchema.parse(parsed);
      if (!req.file) return next(new ValidationError('CV file is required'));
      const view = await this.svc.createCandidate(
        input,
        req.file,
        (req as any).cvMimeType,
      );
      res.status(201).json({ candidate: view });
    } catch (e) {
      next(e);
    }
  };

  list = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const query = listQuerySchema.parse(req.query);
      const result = await this.svc.listCandidates(query);
      res.json(result);
    } catch (e) {
      next(e);
    }
  };

  remove = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = uuidParamSchema.parse(req.params);
      await this.svc.deleteCandidate(id);
      res.status(204).send();
    } catch (e) {
      next(e);
    }
  };

  downloadCv = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = uuidParamSchema.parse(req.params);
      const { stream, metadata } = await this.svc.getCv(id);
      res.set({
        'Content-Type': metadata.mimeType,
        'Content-Length': String(metadata.sizeBytes),
        'Content-Disposition': `attachment; filename="${metadata.originalName.replace(/"/g, '')}"; filename*=UTF-8''${encodeURIComponent(metadata.originalName)}`,
      });
      stream.pipe(res);
    } catch (e) {
      next(e);
    }
  };
}
