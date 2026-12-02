import { NextResponse } from 'next/server';
import path from 'path';
import { getActiveResume, saveActiveResume, clearActiveResume } from '@/lib/resumeStore';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

const ALLOWED_EXTENSIONS = new Set(['.pdf', '.doc', '.docx']);
const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

function inferMimeType(ext, rawType) {
  if (rawType && ALLOWED_MIME_TYPES.has(rawType)) return rawType;
  if (ext === '.doc') return 'application/msword';
  if (ext === '.docx') {
    return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  }
  return 'application/pdf';
}

export async function GET() {
  const activeDoc = getActiveResume();
  if (activeDoc) {
    return NextResponse.json({
      ok: true,
      resume: {
        filename: activeDoc.originalName,
        size: activeDoc.size,
        mimeType: activeDoc.mimeType,
        uploadedAt: activeDoc.uploadedAt,
      },
    });
  }
  return NextResponse.json({ ok: true, resume: null });
}

export async function POST(request) {
  try {
    const formData = await request.formData();
    const file = formData.get('document') || formData.get('resume');

    if (!file || typeof file === 'string') {
      return NextResponse.json(
        { ok: false, error: 'No document file uploaded.' },
        { status: 400 }
      );
    }

    const originalName = file.name || 'document.pdf';
    const ext = path.extname(originalName).toLowerCase();
    const isAllowedExt = ALLOWED_EXTENSIONS.has(ext);
    const isAllowedMime = ALLOWED_MIME_TYPES.has(file.type);

    if (!isAllowedExt && !isAllowedMime) {
      return NextResponse.json(
        { ok: false, error: 'Only PDF, DOC, or DOCX documents are allowed.' },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_BYTES) {
      return NextResponse.json(
        { ok: false, error: 'File size exceeds 5 MB limit.' },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const mimeType = inferMimeType(ext, file.type);

    const saved = saveActiveResume(originalName, buffer, file.size, mimeType);
    console.log(
      `[Document Uploaded] ${saved.originalName} (${(saved.size / 1024).toFixed(1)} KB)`
    );

    return NextResponse.json({
      ok: true,
      message: 'Document uploaded successfully.',
      filename: saved.originalName,
      size: saved.size,
      mimeType: saved.mimeType,
    });
  } catch (err) {
    console.error('[Document Upload Error]', err);
    return NextResponse.json(
      { ok: false, error: err.message || 'Failed to process document upload.' },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  clearActiveResume();
  return NextResponse.json({ ok: true, message: 'Document cleared.' });
}
