// Mock dotenv and dotenv-expand so tests control process.env directly
jest.mock('dotenv', () => ({ config: jest.fn(() => ({ parsed: {} })) }));
jest.mock('dotenv-expand', () => ({ expand: jest.fn() }));

// Ensure DATABASE_URL is set before env.ts parses process.env at import time
process.env.DATABASE_URL =
  process.env.DATABASE_URL ?? 'postgresql://u:p@h:5432/d';

import * as fsSync from 'fs';
import * as fs from 'fs/promises';
import * as os from 'os';
import * as path from 'path';
import { FileStorage } from '../../lib/file-storage';

describe('FileStorage', () => {
  let tmpDir: string;
  let storage: FileStorage;

  beforeEach(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'cv-test-'));
    storage = new FileStorage(tmpDir);
  });
  afterEach(async () => {
    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  it('save() writes buffer with UUID name + sanitized extension', async () => {
    const meta = await storage.save({
      buffer: Buffer.from('hello'),
      originalName: 'Mi CV (final).PDF',
      mimeType: 'application/pdf',
    });
    expect(meta.storagePath).toMatch(/[0-9a-f-]{36}\.pdf$/);
    expect(meta.mimeType).toBe('application/pdf');
    expect(meta.sizeBytes).toBe(5);
    expect(meta.originalName).toBe('Mi CV (final).PDF');
    const written = await fs.readFile(meta.storagePath);
    expect(written.toString()).toBe('hello');
  });

  it('save() rejects extension other than .pdf or .docx', async () => {
    await expect(
      storage.save({
        buffer: Buffer.from('x'),
        originalName: 'evil.exe',
        mimeType: 'application/octet-stream',
      }),
    ).rejects.toThrow();
  });

  it('delete() removes the file', async () => {
    const meta = await storage.save({
      buffer: Buffer.from('a'),
      originalName: 'cv.pdf',
      mimeType: 'application/pdf',
    });
    await storage.delete(meta.storagePath);
    await expect(fs.access(meta.storagePath)).rejects.toThrow();
  });

  it('delete() is idempotent when file already missing', async () => {
    await expect(
      storage.delete(path.join(tmpDir, 'missing.pdf')),
    ).resolves.toBeUndefined();
  });

  it('createReadStream() throws if path escapes baseDir', () => {
    const escapingPath = path.join(tmpDir, '..', '..', 'etc', 'passwd');
    expect(() => storage.createReadStream(escapingPath)).toThrow(
      /outside upload dir/,
    );
  });

  it('createReadStream() throws if file missing', () => {
    expect(() =>
      storage.createReadStream(path.join(tmpDir, 'missing.pdf')),
    ).toThrow(/ENOENT|missing/i);
  });

  it('createReadStream() returns a readable stream for an existing file', async () => {
    const meta = await storage.save({
      buffer: Buffer.from('content'),
      originalName: 'cv.pdf',
      mimeType: 'application/pdf',
    });
    const stream = storage.createReadStream(meta.storagePath);
    expect(stream).toBeDefined();
    expect(typeof stream.pipe).toBe('function');
  });

  it('delete() re-throws non-ENOENT errors', async () => {
    // Create a file then make it read-only to trigger EPERM, or use a directory path (unlink fails on dirs)
    const dirPath = path.join(tmpDir, 'subdir');
    await fs.mkdir(dirPath);
    // On Linux, unlinking a directory fails with EISDIR (a non-ENOENT error)
    await expect(storage.delete(dirPath)).rejects.toMatchObject({
      code: expect.stringMatching(/EISDIR|EPERM/),
    });
  });
});
