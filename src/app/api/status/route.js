import { NextResponse } from 'next/server';
import { getActiveResume } from '@/lib/resumeStore';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const gmailUser = process.env.GMAIL_USER ? process.env.GMAIL_USER.trim() : '';
  const gmailPass = process.env.GMAIL_APP_PASSWORD ? process.env.GMAIL_APP_PASSWORD.trim() : '';
  const senderName = process.env.SENDER_NAME ? process.env.SENDER_NAME.trim() : null;

  const configured = Boolean(gmailUser && gmailPass);
  const activeResume = getActiveResume();

  return NextResponse.json({
    ok: true,
    configured,
    gmailUser: gmailUser || null,
    senderName,
    hasResume: Boolean(activeResume),
    resume: activeResume
      ? {
          filename: activeResume.originalName,
          size: activeResume.size,
          uploadedAt: activeResume.uploadedAt,
        }
      : null,
  });
}
