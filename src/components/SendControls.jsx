'use client';

import React from 'react';
import {
  Send,
  MailCheck,
  Square,
  RotateCcw,
  Play,
  CheckCircle2,
  XCircle,
  Clock,
  Paperclip,
} from 'lucide-react';

export default function SendControls({
  hasExcel,
  hasResume,
  resumeName,
  hasSubject,
  hasBody,
  validCount,
  pendingCount,
  sentCount,
  failedCount,
  isSending,
  isStopped,
  onOpenTestModal,
  onOpenConfirmModal,
  onStopSending,
  onResumeSending,
  onRetryFailed,
  gmailConfigured,
}) {
  const isReady = hasExcel && hasSubject && hasBody;

  const missingItems = [];
  if (!hasExcel) missingItems.push('Excel contacts sheet with valid emails');
  if (!hasSubject) missingItems.push('Email Subject');
  if (!hasBody) missingItems.push('Email Message');

  const totalActionable = sentCount + failedCount + pendingCount;
  const processed = sentCount + failedCount;
  const progressPercent = totalActionable > 0 ? Math.round((processed / totalActionable) * 100) : 0;

  return (
    <div className="action-bar-card">
      <div className="action-bar-top">
        <div>
          <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 10, color: 'var(--gec-navy)' }}>
            Campaign Readiness Checklist
          </div>
          <div className="requirements-list">
            <span className={`req-pill ${hasExcel ? 'met' : 'unmet'}`}>
              {hasExcel ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
              HR Contacts ({validCount} valid)
            </span>
            <span className={`req-pill ${hasSubject ? 'met' : 'unmet'}`}>
              {hasSubject ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
              Subject
            </span>
            <span className={`req-pill ${hasBody ? 'met' : 'unmet'}`}>
              {hasBody ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
              Message
            </span>
            <span className={`req-pill ${hasResume ? 'met' : 'optional'}`}>
              {hasResume ? <CheckCircle2 size={14} /> : <Paperclip size={13} />}
              {hasResume ? `Attachment: ${resumeName}` : 'Attachment: Optional'}
            </span>
          </div>

          {!isReady && (
            <p style={{ fontSize: 12, color: 'var(--danger)', marginTop: 10 }}>
              ⚠️ Missing to enable sending: <strong>{missingItems.join(', ')}</strong>
            </p>
          )}

          {isReady && !gmailConfigured && (
            <p style={{ fontSize: 12, color: 'var(--warning)', marginTop: 10 }}>
              ⚠️ Configure GMAIL_USER and GMAIL_APP_PASSWORD in .env.local (or Vercel) before sending.
            </p>
          )}
        </div>

        <div className="action-buttons-group">
          <button
            type="button"
            className="btn btn-outline"
            onClick={onOpenTestModal}
            disabled={!isReady || isSending}
            title={
              !isReady
                ? `Complete checklist to enable: ${missingItems.join(', ')}`
                : 'Send a test email to your own inbox'
            }
          >
            <MailCheck size={16} color="#0b2c59" />
            Send test mail
          </button>

          {isSending ? (
            <button
              type="button"
              className="btn btn-danger btn-lg"
              onClick={onStopSending}
              title="Halt the sending loop immediately"
            >
              <Square size={16} fill="white" />
              Stop
            </button>
          ) : (
            <>
              {isStopped && pendingCount > 0 && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={onResumeSending}
                  title="Resume sending remaining pending emails"
                >
                  <Play size={16} />
                  Resume ({pendingCount} pending)
                </button>
              )}

              {failedCount > 0 && (
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={onRetryFailed}
                  title="Retry sending only to failed contacts"
                  style={{ borderColor: 'var(--danger-border)', color: 'var(--danger)' }}
                >
                  <RotateCcw size={15} />
                  Retry Failed ({failedCount})
                </button>
              )}

              <button
                type="button"
                className="btn btn-success btn-lg"
                onClick={onOpenConfirmModal}
                disabled={!isReady || pendingCount === 0}
                title={
                  !isReady
                    ? `Complete checklist to enable: ${missingItems.join(', ')}`
                    : pendingCount === 0
                    ? 'No pending contacts to send'
                    : `Send to ${pendingCount} HRs`
                }
              >
                <Send size={16} />
                Send to all HRs {pendingCount > 0 ? `(${pendingCount})` : ''}
              </button>
            </>
          )}
        </div>
      </div>

      {(isSending || processed > 0) && (
        <div className="progress-container">
          <div className="progress-header">
            <div>
              <span>
                <strong>Sent {sentCount} / {totalActionable}</strong>
              </span>
              {failedCount > 0 && (
                <span style={{ color: 'var(--danger)', marginLeft: 12 }}>
                  ({failedCount} failed)
                </span>
              )}
              {isSending && (
                <span style={{ color: 'var(--text-muted)', marginLeft: 12, fontSize: 12 }}>
                  <Clock size={12} style={{ display: 'inline', marginRight: 4 }} />
                  3s delay between emails active
                </span>
              )}
            </div>
            <span>{progressPercent}% Complete</span>
          </div>

          <div className="progress-track">
            <div
              className="progress-fill"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
