import { NextResponse } from 'next/server';
import path from 'path';
import { getActiveResume, saveActiveResume, clearActiveResume } from '@/lib/resumeStore';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_RESUME_BYTES = 5 * 1024 * 1024; // 5 MB

export async function GET() {
  const activeResume = getActiveResume();
  if (activeResume) {
    return NextResponse.json({
      ok: true,
      resume: {
        filename: activeResume.originalName,
        size: activeResume.size,
        uploadedAt: activeResume.uploadedAt,
      },
    });
  }
  return NextResponse.json({ ok: true, resume: null });
}

export async function POST(request) {
  try {
    const formData = await request.formData();
    const file = formData.get('resume');

    if (!file || typeof file === 'string') {
      return NextResponse.json(
        { ok: false, error: 'No resume file uploaded.' },
        { status: 400 }
      );
    }

    const originalName = file.name || 'resume.pdf';
    const isPdfExt = path.extname(originalName).toLowerCase() === '.pdf';
    const isPdfMime = file.type === 'application/pdf';

    if (!isPdfExt && !isPdfMime) {
      return NextResponse.json(
        { ok: false, error: 'Only PDF files (.pdf) are allowed.' },
        { status: 400 }
      );
    }

    if (file.size > MAX_RESUME_BYTES) {
      return NextResponse.json(
        { ok: false, error: 'File size exceeds 5 MB limit.' },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const saved = saveActiveResume(originalName, buffer, file.size);
    console.log(
      `[Resume Uploaded] ${saved.originalName} (${(saved.size / 1024).toFixed(1)} KB)`
    );

    return NextResponse.json({
      ok: true,
      message: 'Resume uploaded successfully.',
      filename: saved.originalName,
      size: saved.size,
    });
  } catch (err) {
    console.error('[Resume Upload Error]', err);
    return NextResponse.json(
      { ok: false, error: err.message || 'Failed to process resume upload.' },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  clearActiveResume();
  return NextResponse.json({ ok: true, message: 'Resume cleared.' });
}
