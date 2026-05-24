import { Router } from 'express';
import { CandidatesController } from '../controllers/candidates.controller';
import { CandidatesService } from '../services/candidates.service';
import { CandidatesRepository } from '../repositories/candidates.repository';
import { FileStorage } from '../lib/file-storage';
import { cvUploadMiddleware } from '../middlewares/upload.middleware';
import { env } from '../config/env';
import prisma from '../lib/prisma';

const repo    = new CandidatesRepository(prisma);
const storage = new FileStorage(env.CV_UPLOAD_DIR);
const svc     = new CandidatesService(repo, storage);
const ctrl    = new CandidatesController(svc);

export const candidatesRouter = Router();

candidatesRouter.post(  '/',         cvUploadMiddleware, ctrl.create);
candidatesRouter.get(   '/',         ctrl.list);
candidatesRouter.delete('/:id',      ctrl.remove);
candidatesRouter.get(   '/:id/cv',   ctrl.downloadCv);
