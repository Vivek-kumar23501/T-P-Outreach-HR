'use client';

import React, { useRef, useState } from 'react';
import { Mail, Tag, Eye, Paperclip } from 'lucide-react';
import { personalizeTemplate } from '@/utils/templateHelper';

export default function TemplateEditor({
  subject,
  setSubject,
  body,
  setBody,
  firstContact,
  resume,
  disabled,
}) {
  const [activeField, setActiveField] = useState('body');
  const subjectInputRef = useRef(null);
  const bodyTextareaRef = useRef(null);

  const insertPlaceholder = (tag) => {
    if (disabled) return;

    if (activeField === 'subject' && subjectInputRef.current) {
      const input = subjectInputRef.current;
      const start = input.selectionStart ?? subject.length;
      const end = input.selectionEnd ?? subject.length;
      const newSubject = subject.slice(0, start) + tag + subject.slice(end);
      setSubject(newSubject);
      setTimeout(() => {
        input.focus();
        input.setSelectionRange(start + tag.length, start + tag.length);
      }, 0);
    } else {
      const textarea = bodyTextareaRef.current;
      if (!textarea) return;
      const start = textarea.selectionStart ?? body.length;
      const end = textarea.selectionEnd ?? body.length;
      const newBody = body.slice(0, start) + tag + body.slice(end);
      setBody(newBody);
      setTimeout(() => {
        textarea.focus();
        textarea.setSelectionRange(start + tag.length, start + tag.length);
      }, 0);
    }
  };

  const previewContact = firstContact || {
    company: 'Acme Technologies',
    hrName: 'Hiring Manager',
    email: 'hr@acmetech.com',
  };

  const hasContent = Boolean(subject.trim() || body.trim());

  return (
    <div className="card">
      <div className="card-header">
        <div className="card-title-group">
          <div className="card-icon">
            <Mail size={20} />
          </div>
          <div>
            <span className="card-step-badge">Step 3 • Required</span>
            <h3 className="card-title">Compose HR Email Template</h3>
            <span className="card-subtitle">
              Write your own subject and message. Use placeholders for dynamic personalization.
            </span>
          </div>
        </div>
      </div>

      <div className="placeholder-chips">
        <span className="placeholder-hint-label">Click to insert variable:</span>
        <button
          type="button"
          className="chip-btn"
          onClick={() => insertPlaceholder('{{company}}')}
          disabled={disabled}
          title="Inserts company name from Excel"
        >
          <Tag size={12} /> {'{{company}}'}
        </button>
        <button
          type="button"
          className="chip-btn"
          onClick={() => insertPlaceholder('{{hr}}')}
          disabled={disabled}
          title="Inserts HR name from Excel (or 'Hiring Manager' if empty)"
        >
          <Tag size={12} /> {'{{hr}}'}
        </button>
        <span style={{ fontSize: 12, color: 'var(--text-muted)', marginLeft: 4 }}>
          ({'{{hr}}'} defaults to &quot;Hiring Manager&quot; if blank in sheet)
        </span>
      </div>

      <div className={`editor-split ${hasContent ? 'with-preview' : ''}`}>
        <div>
          <div className="form-group">
            <label className="form-label">Email Subject</label>
            <input
              ref={subjectInputRef}
              type="text"
              className="form-input"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              onFocus={() => setActiveField('subject')}
              placeholder="Write your subject here, e.g. Campus Placement Invitation – GEC West Champaran ({{company}})"
              disabled={disabled}
            />
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Email Message (Plain Text)</label>
            <textarea
              ref={bodyTextareaRef}
              className="form-textarea"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              onFocus={() => setActiveField('body')}
              placeholder={`Write your message here, e.g.\nDear {{hr}},\n\nWarm greetings from the Training & Placement Cell, Government Engineering College, West Champaran.\nWe would like to invite {{company}} for our upcoming campus placement drive...`}
              disabled={disabled}
            />
          </div>
        </div>

        {hasContent && (
          <div className="live-preview-window">
            <div className="preview-window-bar">
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Eye size={14} /> Live Email Preview
              </span>
              <div className="preview-window-dots">
                <span style={{ fontSize: 11, fontWeight: 500, opacity: 0.9, marginRight: 6 }}>
                  {firstContact ? `Row 1: ${previewContact.company}` : 'Sample Preview'}
                </span>
                <span className="preview-dot" />
                <span className="preview-dot" />
                <span className="preview-dot" />
              </div>
            </div>

            <div className="preview-window-meta">
              <div className="preview-meta-row">
                <span className="preview-field-label">To:</span>
                <span style={{ fontFamily: 'var(--font-mono), monospace', color: '#0b2c59' }}>
                  {previewContact.email || 'hr@company.com'}
                </span>
              </div>
              <div className="preview-meta-row">
                <span className="preview-field-label">Subject:</span>
                <span className="preview-subject">
                  {subject ? (
                    personalizeTemplate(subject, previewContact)
                  ) : (
                    <em style={{ color: 'var(--text-subtle)' }}>(Empty subject)</em>
                  )}
                </span>
              </div>
            </div>

            <div className="preview-body">
              {body ? (
                personalizeTemplate(body, previewContact)
              ) : (
                <em style={{ color: 'var(--text-subtle)' }}>(Empty message)</em>
              )}
            </div>

            <div className="preview-attachment-bar">
              <Paperclip size={13} />
              {resume ? (
                <span>
                  Attached: <strong>{resume.filename}</strong>
                </span>
              ) : (
                <span>No attachment (Text-only email)</span>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
