import * as crypto from 'crypto';
import * as fs from 'fs';
import * as fsp from 'fs/promises';
import * as path from 'path';
import { logger } from './logger';

const ALLOWED_EXTENSIONS = new Set(['.pdf', '.docx']);

export interface SavedCvMetadata {
  storagePath: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
}

export interface SaveInput {
  buffer: Buffer;
  originalName: string;
  mimeType: string;
}

export class FileStorage {
  constructor(private readonly baseDir: string) {}

  async save(input: SaveInput): Promise<SavedCvMetadata> {
    const ext = path.extname(input.originalName).toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      throw new Error(`Unsupported extension: ${ext}`);
    }
    await fsp.mkdir(this.baseDir, { recursive: true });
    const storagePath = path.join(this.baseDir, `${crypto.randomUUID()}${ext}`);
    await fsp.writeFile(storagePath, input.buffer);
    return {
      storagePath,
      originalName: input.originalName,
      mimeType: input.mimeType,
      sizeBytes: input.buffer.length,
    };
  }

  async delete(filePath: string): Promise<void> {
    try {
      await fsp.unlink(filePath);
    } catch (err: any) {
      if (err.code === 'ENOENT') {
        logger.warn(`FileStorage.delete: file already missing: ${filePath}`);
        return;
      }
      throw err;
    }
  }

  createReadStream(filePath: string): fs.ReadStream {
    const resolved = path.resolve(filePath);
    const base = path.resolve(this.baseDir);
    if (!resolved.startsWith(base + path.sep) && resolved !== base) {
      throw new Error(`Path outside upload dir: ${filePath}`);
    }
    if (!fs.existsSync(resolved)) {
      throw new Error(`ENOENT: file missing: ${filePath}`);
    }
    return fs.createReadStream(resolved);
  }
}
