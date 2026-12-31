import path from 'path';
import fs from 'fs/promises';
import { randomUUID } from 'crypto';

const uploadsDir = path.resolve(process.cwd(), 'uploads');
/** Private product files live outside the static `/uploads` directory. */
const privateDir = path.resolve(process.cwd(), 'private-uploads');

const ensureUploadsDir = async (): Promise<void> => {
    await fs.mkdir(uploadsDir, { recursive: true });
};

const ensurePrivateDir = async (): Promise<void> => {
    await fs.mkdir(privateDir, { recursive: true });
};

const saveBase64File = async (
    base64Data: string,
    fileName: string,
): Promise<string> => {
    await ensureUploadsDir();
    const safeName = path.basename(fileName).replace(/[^a-zA-Z0-9._-]/g, '_');
    const filePath = path.join(uploadsDir, safeName);
    await fs.writeFile(filePath, base64Data, 'base64');
    return `/uploads/${safeName}`;
};

/**
 * Stores a seller's downloadable asset privately and returns its storage key.
 * The key is never a public URL — downloads are authorized via paid orders.
 */
const savePrivateFile = async (
    data: Buffer,
    fileName: string,
): Promise<{ fileKey: string; fileSize: number }> => {
    await ensurePrivateDir();
    const safeName = path.basename(fileName).replace(/[^a-zA-Z0-9._-]/g, '_') || 'asset';
    const storedName = `${Date.now()}-${randomUUID()}-${safeName}`;
    await fs.writeFile(path.join(privateDir, storedName), data);
    return { fileKey: `private/${storedName}`, fileSize: data.length };
};

const resolvePrivateFilePath = (fileKey: string): string | null => {
    if (!fileKey.startsWith('private/')) return null;
    const name = fileKey.slice('private/'.length);
    if (!name || name !== path.basename(name)) return null;
    return path.join(privateDir, name);
};

const deleteFile = async (fileKey: string): Promise<void> => {
    if (fileKey.startsWith('private/')) {
        const target = resolvePrivateFilePath(fileKey);
        if (target) await fs.unlink(target).catch(() => undefined);
        return;
    }
    if (!fileKey.startsWith('/uploads/')) {
        return;
    }
    const filePath = path.join(uploadsDir, path.basename(fileKey));
    await fs.unlink(filePath).catch(() => undefined);
};

export const fileStorageService = {
    uploadsDir,
    privateDir,
    ensureUploadsDir,
    ensurePrivateDir,
    saveBase64File,
    savePrivateFile,
    resolvePrivateFilePath,
    deleteFile,
};
