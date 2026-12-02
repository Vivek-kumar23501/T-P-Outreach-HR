'use client';

import React, { useRef, useState } from 'react';
import { FileText, Upload, Check, AlertCircle, Trash2, Loader2 } from 'lucide-react';
import { formatFileSize } from '@/utils/templateHelper';

export default function ResumeUploader({
  resume,
  onResumeUploaded,
  onResumeRemoved,
  disabled,
}) {
  const fileInputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);

  const handleUpload = async (file) => {
    if (!file) return;

    const lower = file.name.toLowerCase();
    const isAllowedExt =
      lower.endsWith('.pdf') || lower.endsWith('.doc') || lower.endsWith('.docx');
    const isAllowedMime =
      file.type === 'application/pdf' ||
      file.type === 'application/msword' ||
      file.type ===
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

    if (!isAllowedExt && !isAllowedMime) {
      setErrorMessage('Only PDF, DOC, or DOCX documents are allowed.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setErrorMessage(
        `File is too large (${formatFileSize(file.size)}). Max allowed size is 5 MB.`
      );
      return;
    }

    setErrorMessage(null);
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append('document', file);

      const response = await fetch('/api/resume', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (!response.ok || !data.ok) {
        throw new Error(data.error || 'Failed to upload document to server.');
      }

      onResumeUploaded(
        {
          filename: data.filename || file.name,
          size: data.size || file.size,
          mimeType: data.mimeType || file.type || 'application/pdf',
        },
        file
      );
    } catch (err) {
      setErrorMessage(err.message || 'Network error while uploading document.');
    } finally {
      setUploading(false);
    }
  };

  const handleRemove = async () => {
    try {
      await fetch('/api/resume', { method: 'DELETE' });
    } catch (err) {
      console.warn('Error deleting document from server:', err);
    }
    onResumeRemoved();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (disabled || uploading) return;
    const file = e.dataTransfer.files?.[0];
    if (file) handleUpload(file);
  };

  return (
    <div className="card">
      <div className="card-header">
        <div className="card-title-group">
          <div className="card-icon" style={{ backgroundColor: '#fff7ed', color: '#ea7c1c' }}>
            <FileText size={20} />
          </div>
          <div>
            <span className="card-step-badge">Step 2 • Optional</span>
            <h3 className="card-title">Attach Brochure / Document</h3>
            <span className="card-subtitle">PDF, DOC, or DOCX (Max 5 MB)</span>
          </div>
        </div>
        <span className="badge badge-saffron">Optional</span>
      </div>

      {!resume ? (
        <>
          <div
            className={`dropzone ${isDragging ? 'drag-active' : ''}`}
            onClick={() => !uploading && !disabled && fileInputRef.current?.click()}
            onDrop={handleDrop}
            onDragOver={(e) => {
              e.preventDefault();
              if (!disabled && !uploading) setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
          >
            <input
              type="file"
              ref={fileInputRef}
              style={{ display: 'none' }}
              accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              onChange={(e) => {
                if (e.target.files?.[0]) handleUpload(e.target.files[0]);
                e.target.value = '';
              }}
              disabled={disabled || uploading}
            />
            {uploading ? (
              <>
                <div className="dropzone-icon-circle">
                  <Loader2 size={20} className="spin" />
                </div>
                <p className="dropzone-text">Uploading document...</p>
              </>
            ) : (
              <>
                <div className="dropzone-icon-circle">
                  <Upload size={20} />
                </div>
                <p className="dropzone-text">
                  Click or drag Brochure / Letter here
                </p>
                <span className="dropzone-hint">
                  Skip this step to send plain-text emails without attachment
                </span>
              </>
            )}
          </div>

          {errorMessage && (
            <div className="alert alert-danger" style={{ marginTop: 12, marginBottom: 0 }}>
              <AlertCircle size={16} />
              <div className="alert-content">{errorMessage}</div>
            </div>
          )}
        </>
      ) : (
        <div>
          <div className="file-card">
            <div className="file-info">
              <div className="file-icon pdf">
                <FileText size={20} />
              </div>
              <div className="file-details">
                <p className="file-name">{resume.filename}</p>
                <p className="file-meta">{formatFileSize(resume.size)} • Ready to attach</p>
              </div>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={handleRemove}
              disabled={disabled}
              title="Remove attached document"
            >
              <Trash2 size={16} color="#dc2626" />
            </button>
          </div>

          <div style={{ marginTop: 12 }}>
            <span className="badge badge-success">
              <Check size={12} /> Will be attached to all outbound emails
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
