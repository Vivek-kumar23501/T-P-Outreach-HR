import fs from 'fs';
import os from 'os';
import path from 'path';

// On Vercel, process.cwd() is read-only so use the writable temp directory
const UPLOADS_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), 'placement-mailer-uploads')
  : path.join(process.cwd(), 'uploads');

const META_FILE = path.join(UPLOADS_DIR, 'resume-meta.json');

export function ensureUploadsDir() {
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
  return UPLOADS_DIR;
}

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

export function saveActiveResume(originalName, buffer, size, mimeType = 'application/pdf') {
  ensureUploadsDir();

  const previous = getActiveResume();
  const ext = path.extname(originalName || '').toLowerCase() || '.pdf';
  const safeBaseName = `document_${Date.now()}${ext}`;
  const filePath = path.join(UPLOADS_DIR, safeBaseName);

  fs.writeFileSync(filePath, buffer);

  if (previous && previous.path && previous.path !== filePath) {
    try {
      if (fs.existsSync(previous.path)) {
        fs.unlinkSync(previous.path);
      }
    } catch (err) {
      console.warn('Failed to clean up old document:', err.message);
    }
  }

  const meta = {
    filename: safeBaseName,
    originalName,
    mimeType,
    path: filePath,
    size,
    uploadedAt: new Date().toISOString(),
  };

  fs.writeFileSync(META_FILE, JSON.stringify(meta, null, 2), 'utf-8');
  return meta;
}

export function clearActiveResume() {
  const current = getActiveResume();
  if (current && current.path) {
    try {
      if (fs.existsSync(current.path)) {
        fs.unlinkSync(current.path);
      }
    } catch (err) {
      console.warn('Error deleting document:', err.message);
    }
  }

  try {
    if (fs.existsSync(META_FILE)) {
      fs.unlinkSync(META_FILE);
    }
  } catch (err) {
    console.warn('Error deleting document metadata:', err.message);
  }
}
