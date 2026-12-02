import fs from 'fs';
import os from 'os';
import path from 'path';

// On Vercel, process.cwd() is read-only so use the writable temp directory
const UPLOADS_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), 'placement-mailer-uploads')
  : path.join(process.cwd(), 'uploads');

const META_FILE = path.join(UPLOADS_DIR, 'resume-meta.json');

/**
 * Ensures the uploads directory exists on disk.
 */
export function ensureUploadsDir() {
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
  return UPLOADS_DIR;
}

/**
 * Reads the currently active resume metadata from disk (if the PDF still exists).
 * @returns {{ filename: string, originalName: string, path: string, size: number, uploadedAt: string } | null}
 */
export function getActiveResume() {
  try {
    if (!fs.existsSync(META_FILE)) {
      return null;
    }
    const raw = fs.readFileSync(META_FILE, 'utf-8');
    const meta = JSON.parse(raw);
    if (!meta || !meta.path || !fs.existsSync(meta.path)) {
      return null;
    }
    return meta;
  } catch {
    return null;
  }
}

/**
 * Saves a newly uploaded PDF buffer to disk and cleans up any previous resume file.
 * @param {string} originalName
 * @param {Buffer} buffer
 * @param {number} size
 */
export function saveActiveResume(originalName, buffer, size) {
  ensureUploadsDir();

  const previous = getActiveResume();
  const safeBaseName = `resume_${Date.now()}.pdf`;
  const filePath = path.join(UPLOADS_DIR, safeBaseName);

  fs.writeFileSync(filePath, buffer);

  if (previous && previous.path && previous.path !== filePath) {
    try {
      if (fs.existsSync(previous.path)) {
        fs.unlinkSync(previous.path);
      }
    } catch (err) {
      console.warn('Failed to clean up old resume:', err.message);
    }
  }

  const meta = {
    filename: safeBaseName,
    originalName,
    path: filePath,
    size,
    uploadedAt: new Date().toISOString(),
  };

  fs.writeFileSync(META_FILE, JSON.stringify(meta, null, 2), 'utf-8');
  return meta;
}

/**
 * Deletes the active resume PDF and metadata file from disk.
 */
export function clearActiveResume() {
  const current = getActiveResume();
  if (current && current.path) {
    try {
      if (fs.existsSync(current.path)) {
        fs.unlinkSync(current.path);
      }
    } catch (err) {
      console.warn('Error deleting resume PDF:', err.message);
    }
  }

  try {
    if (fs.existsSync(META_FILE)) {
      fs.unlinkSync(META_FILE);
    }
  } catch (err) {
    console.warn('Error deleting resume metadata:', err.message);
  }
}
