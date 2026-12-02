import { NextResponse } from 'next/server';
import fs from 'fs';
import nodemailer from 'nodemailer';
import { getActiveResume } from '@/lib/resumeStore';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const MAX_RESUME_BYTES = 5 * 1024 * 1024;

function isValidEmail(email) {
  if (typeof email !== 'string') return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export async function POST(request) {
  let recipientForLog = '';

  try {
    const payload = await request.json();
    const { to, subject, body, resumeAttachment } = payload || {};
    recipientForLog = to || '';

    if (!to || !isValidEmail(to)) {
      return NextResponse.json(
        {
          ok: false,
          error: `Invalid or missing recipient email address: "${to || ''}"`,
        },
        { status: 400 }
      );
    }

    if (!subject || typeof subject !== 'string' || !subject.trim()) {
      return NextResponse.json(
        { ok: false, error: 'Email subject cannot be empty.' },
        { status: 400 }
      );
    }

    if (!body || typeof body !== 'string' || !body.trim()) {
      return NextResponse.json(
        { ok: false, error: 'Email body cannot be empty.' },
        { status: 400 }
      );
    }

    // Prefer disk-stored resume; fallback to client-provided base64 for stateless Vercel containers
    let attachment = null;
    const activeResume = getActiveResume();

    if (activeResume && fs.existsSync(activeResume.path)) {
      attachment = {
        filename: activeResume.originalName,
        path: activeResume.path,
        contentType: 'application/pdf',
      };
    } else if (
      resumeAttachment &&
      typeof resumeAttachment.contentBase64 === 'string' &&
      resumeAttachment.contentBase64.trim()
    ) {
      const buffer = Buffer.from(resumeAttachment.contentBase64, 'base64');
      if (buffer.length > 0 && buffer.length <= MAX_RESUME_BYTES) {
        const filename =
          typeof resumeAttachment.filename === 'string' && resumeAttachment.filename.trim()
            ? resumeAttachment.filename.trim()
            : 'resume.pdf';
        attachment = {
          filename,
          content: buffer,
          contentType: 'application/pdf',
        };
      }
    }

    if (!attachment) {
      return NextResponse.json(
        {
          ok: false,
          error: 'Resume PDF is missing or not yet uploaded. Please upload your resume first.',
        },
        { status: 400 }
      );
    }

    const gmailUser = process.env.GMAIL_USER ? process.env.GMAIL_USER.trim() : '';
    const gmailPass = process.env.GMAIL_APP_PASSWORD
      ? process.env.GMAIL_APP_PASSWORD.replace(/\s+/g, '').trim()
      : '';

    if (!gmailUser || !gmailPass) {
      return NextResponse.json(
        {
          ok: false,
          error:
            'Gmail credentials not configured in environment variables (.env.local or Vercel Settings). Please define GMAIL_USER and GMAIL_APP_PASSWORD.',
        },
        { status: 500 }
      );
    }

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: gmailUser,
        pass: gmailPass,
      },
    });

    const senderName = process.env.SENDER_NAME ? process.env.SENDER_NAME.trim() : '';
    const fromAddress = senderName ? `"${senderName}" <${gmailUser}>` : gmailUser;

    const info = await transporter.sendMail({
      from: fromAddress,
      to: to.trim(),
      subject: subject.trim(),
      text: body.trim(),
      attachments: [attachment],
    });

    console.log(
      `[Email Sent] To: ${to.trim()} | Subject: "${subject.trim()}" | ID: ${info.messageId}`
    );

    return NextResponse.json({
      ok: true,
      messageId: info.messageId,
      recipient: to.trim(),
    });
  } catch (error) {
    console.error(`[Email Error] Failed sending to ${recipientForLog}:`, error.message);

    let errorMessage = error.message || 'Failed to send email.';
    if (error.code === 'EAUTH' || error.responseCode === 535) {
      errorMessage =
        'Gmail authentication failed. Please check GMAIL_USER and ensure GMAIL_APP_PASSWORD is a valid 16-character Google App Password (not your normal Gmail account password).';
    } else if (error.code === 'EENVELOPE') {
      errorMessage = `Invalid recipient address: ${recipientForLog}`;
    }

    return NextResponse.json(
      { ok: false, error: errorMessage },
      { status: 500 }
    );
  }
}
