'use client';

import React, { useState, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import { Sparkles } from 'lucide-react';
import Header from '@/components/Header';
import ExcelUploader from '@/components/ExcelUploader';
import ResumeUploader from '@/components/ResumeUploader';
import TemplateEditor from '@/components/TemplateEditor';
import SendControls from '@/components/SendControls';
import ContactsTable from '@/components/ContactsTable';
import TestMailModal from '@/components/TestMailModal';
import ConfirmSendModal from '@/components/ConfirmSendModal';
import { personalizeTemplate } from '@/utils/templateHelper';

export default function PlacementMailerApp() {
  const [backendStatus, setBackendStatus] = useState({
    loading: true,
    connected: false,
    configured: false,
    gmailUser: null,
    hasResume: false,
  });

  const [excelFile, setExcelFile] = useState(null);
  const [rows, setRows] = useState([]);
  const [excelStats, setExcelStats] = useState(null);

  // Optional college document / brochure
  const [resume, setResume] = useState(null);

  // Template fields always start completely empty (no prefill)
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');

  const [isSending, setIsSending] = useState(false);
  const [isStopped, setIsStopped] = useState(false);
  const stopRequestedRef = useRef(false);
  const resumeFileRef = useRef(null);
  const resumeAttachmentRef = useRef(null);

  const [isTestModalOpen, setIsTestModalOpen] = useState(false);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);

  const checkBackendStatus = async () => {
    try {
      const res = await fetch('/api/status', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setBackendStatus({
          loading: false,
          connected: true,
          configured: data.configured,
          gmailUser: data.gmailUser,
          hasResume: data.hasResume,
        });
        if (data.hasResume && data.resume) {
          setResume((prev) => prev || data.resume);
        }
      } else {
        setBackendStatus({
          loading: false,
          connected: false,
          configured: false,
          gmailUser: null,
          hasResume: false,
        });
      }
    } catch {
      setBackendStatus({
        loading: false,
        connected: false,
        configured: false,
        gmailUser: null,
        hasResume: false,
      });
    }
  };

  useEffect(() => {
    checkBackendStatus();
  }, []);

  const handleExcelParsed = (file, parsedRows, stats) => {
    setExcelFile(file);
    setRows(parsedRows);
    setExcelStats(stats);
    setIsStopped(false);
  };

  const handleClearExcel = () => {
    setExcelFile(null);
    setRows([]);
    setExcelStats(null);
    setIsStopped(false);
  };

  const readFileBase64 = (file) =>
    new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = typeof reader.result === 'string' ? reader.result : '';
        const commaIdx = result.indexOf(',');
        resolve(commaIdx !== -1 ? result.slice(commaIdx + 1) : '');
      };
      reader.onerror = () => resolve('');
      reader.readAsDataURL(file);
    });

  const handleResumeUploaded = async (uploadedResume, fileObj = null) => {
    setResume(uploadedResume);
    if (fileObj) {
      resumeFileRef.current = fileObj;
      if (fileObj.size <= 3.2 * 1024 * 1024) {
        const contentBase64 = await readFileBase64(fileObj);
        resumeAttachmentRef.current = contentBase64
          ? {
              filename: uploadedResume.filename || fileObj.name,
              mimeType: uploadedResume.mimeType || fileObj.type || 'application/pdf',
              contentBase64,
            }
          : null;
      } else {
        resumeAttachmentRef.current = null;
      }
    }
  };

  const handleResumeRemoved = () => {
    resumeFileRef.current = null;
    resumeAttachmentRef.current = null;
    setResume(null);
  };

  const ensureDocumentIfSelected = async () => {
    if (!resume) {
      return { ok: true };
    }

    if (resumeAttachmentRef.current) {
      return { ok: true };
    }

    try {
      const statusRes = await fetch('/api/status', { cache: 'no-store' });
      if (statusRes.ok) {
        const statusData = await statusRes.json();
        if (statusData.hasResume) {
          return { ok: true };
        }
      }

      if (resumeFileRef.current) {
        const formData = new FormData();
        formData.append('document', resumeFileRef.current);
        const uploadRes = await fetch('/api/resume', {
          method: 'POST',
          body: formData,
        });
        const uploadData = await uploadRes.json();
        if (uploadRes.ok && uploadData.ok) {
          return { ok: true };
        }
      }

      setResume(null);
      return { ok: true };
    } catch {
      return { ok: true };
    }
  };

  const sleepWithCancel = async (ms) => {
    const start = Date.now();
    while (Date.now() - start < ms) {
      if (stopRequestedRef.current) return false;
      await new Promise((r) => setTimeout(r, 100));
    }
    return !stopRequestedRef.current;
  };

  const buildSendPayload = (to, emailSubject, emailBody) => {
    const shouldAttach = Boolean(resume);
    const payload = {
      to,
      subject: emailSubject,
      body: emailBody,
      attachDocument: shouldAttach,
    };
    if (shouldAttach && resumeAttachmentRef.current) {
      payload.resumeAttachment = resumeAttachmentRef.current;
    }
    return payload;
  };

  const handleSendTestMail = async (toEmail, testSubject, testBody) => {
    await ensureDocumentIfSelected();

    try {
      const response = await fetch('/api/send-one', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(buildSendPayload(toEmail, testSubject, testBody)),
      });

      const data = await response.json();
      return data;
    } catch (err) {
      return { ok: false, error: err.message || 'Network error' };
    }
  };

  const runSendingLoop = async (sourceRows) => {
    await ensureDocumentIfSelected();

    setIsSending(true);
    setIsStopped(false);
    stopRequestedRef.current = false;

    const updatedRows = sourceRows.map((r) => ({ ...r }));
    let successfullySentInSession = 0;

    for (let i = 0; i < updatedRows.length; i++) {
      if (stopRequestedRef.current) {
        setIsStopped(true);
        break;
      }

      const row = updatedRows[i];

      if (row.status !== 'Pending') {
        continue;
      }

      row.status = 'Sending...';
      setRows([...updatedRows]);

      const personalizedSubject = personalizeTemplate(subject, row);
      const personalizedBody = personalizeTemplate(body, row);

      try {
        const response = await fetch('/api/send-one', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(
            buildSendPayload(row.email, personalizedSubject, personalizedBody)
          ),
        });

        const data = await response.json();

        if (response.ok && data.ok) {
          row.status = 'Sent ✅';
          row.errorMessage = '';
          successfullySentInSession++;
        } else {
          row.status = 'Failed ❌';
          row.errorMessage = data.error || 'Failed to send';
        }
      } catch (err) {
        row.status = 'Failed ❌';
        row.errorMessage = err.message || 'Network error';
      }

      setRows([...updatedRows]);

      if (stopRequestedRef.current) {
        setIsStopped(true);
        break;
      }

      const hasMorePending = updatedRows.slice(i + 1).some((r) => r.status === 'Pending');

      if (hasMorePending) {
        const continueSending = await sleepWithCancel(3000);
        if (!continueSending) {
          setIsStopped(true);
          break;
        }
      }
    }

    setIsSending(false);

    const remainingPending = updatedRows.filter((r) => r.status === 'Pending').length;
    const totalFailed = updatedRows.filter((r) => r.status.startsWith('Failed')).length;

    if (remainingPending === 0 && totalFailed === 0 && successfullySentInSession > 0) {
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
      });
    }
  };

  const handleStartSending = () => {
    runSendingLoop(rows);
  };

  const handleStopSending = () => {
    stopRequestedRef.current = true;
    setIsSending(false);
    setIsStopped(true);
  };

  const handleResumeSending = () => {
    runSendingLoop(rows);
  };

  const handleRetryFailed = () => {
    const updated = rows.map((r) => {
      if (r.status.startsWith('Failed')) {
        return { ...r, status: 'Pending', errorMessage: '' };
      }
      return r;
    });
    setRows(updated);
    runSendingLoop(updated);
  };

  const validContacts = rows.filter((r) => !r.status.startsWith('Skipped'));
  const pendingCount = rows.filter(
    (r) => r.status === 'Pending' || r.status === 'Sending...'
  ).length;
  const sentCount = rows.filter((r) => r.status.startsWith('Sent')).length;
  const failedCount = rows.filter((r) => r.status.startsWith('Failed')).length;
  const skippedCount = rows.filter((r) => r.status.startsWith('Skipped')).length;

  const firstValidContact = validContacts[0] || null;
  const step1Done = Boolean(excelFile && validContacts.length > 0);
  const step3Done = Boolean(subject.trim() && body.trim());

  return (
    <>
      <Header backendStatus={backendStatus} isSending={isSending} />

      <main className="app-container">
        {/* Sleek Workflow Stepper Card */}
        <section className="workflow-hero">
          <div className="workflow-hero-info">
            <div className="workflow-hero-title">
              <Sparkles size={17} color="#ea7c1c" />
              <span>Corporate &amp; HR Placement Outreach Portal</span>
            </div>
            <p className="workflow-hero-desc">
              Upload your recruiter sheet, optionally attach a college brochure/document, compose your invitation, and dispatch personalized emails safely.
            </p>
          </div>

          <div className="stepper-pills">
            <div className={`step-pill ${step1Done ? 'done' : 'active'}`}>
              <span className="step-num">{step1Done ? '✓' : '1'}</span>
              <span>HR Sheet</span>
            </div>
            <div className={`step-pill ${resume ? 'done' : ''}`}>
              <span className="step-num">{resume ? '✓' : '2'}</span>
              <span>Document (Opt.)</span>
            </div>
            <div className={`step-pill ${step3Done ? 'done' : step1Done ? 'active' : ''}`}>
              <span className="step-num">{step3Done ? '✓' : '3'}</span>
              <span>Template &amp; Send</span>
            </div>
          </div>
        </section>

        <div className="layout-grid">
          <ExcelUploader
            excelFile={excelFile}
            stats={excelStats}
            rowsCount={rows.length}
            onExcelParsed={handleExcelParsed}
            onClearExcel={handleClearExcel}
            disabled={isSending}
          />

          <ResumeUploader
            resume={resume}
            onResumeUploaded={handleResumeUploaded}
            onResumeRemoved={handleResumeRemoved}
            disabled={isSending}
          />
        </div>

        <div style={{ marginBottom: 22 }}>
          <TemplateEditor
            subject={subject}
            setSubject={setSubject}
            body={body}
            setBody={setBody}
            firstContact={firstValidContact}
            resume={resume}
            disabled={isSending}
          />
        </div>

        <SendControls
          hasExcel={step1Done}
          hasResume={Boolean(resume)}
          resumeName={resume?.filename || ''}
          hasSubject={Boolean(subject.trim())}
          hasBody={Boolean(body.trim())}
          validCount={validContacts.length}
          pendingCount={pendingCount}
          sentCount={sentCount}
          failedCount={failedCount}
          isSending={isSending}
          isStopped={isStopped}
          onOpenTestModal={() => setIsTestModalOpen(true)}
          onOpenConfirmModal={() => setIsConfirmModalOpen(true)}
          onStopSending={handleStopSending}
          onResumeSending={handleResumeSending}
          onRetryFailed={handleRetryFailed}
          gmailConfigured={backendStatus.configured}
        />

        <ContactsTable rows={rows} />

        <TestMailModal
          isOpen={isTestModalOpen}
          onClose={() => setIsTestModalOpen(false)}
          onSendTest={handleSendTestMail}
          firstContact={firstValidContact}
          subject={subject}
          body={body}
          resume={resume}
        />

        <ConfirmSendModal
          isOpen={isConfirmModalOpen}
          onClose={() => setIsConfirmModalOpen(false)}
          onConfirm={handleStartSending}
          pendingCount={pendingCount}
          skippedCount={skippedCount}
          resume={resume}
        />
      </main>

      <footer className="gec-footer">
        <div className="gec-footer-inner">
          <div className="gec-footer-brand">
            <img
              src="/gecwc-logo.png"
              alt="GEC West Champaran"
              style={{
                width: 28,
                height: 28,
                borderRadius: 6,
                background: 'white',
                padding: 2,
                objectFit: 'contain',
              }}
            />
            <div>
              <strong>Training &amp; Placement Cell</strong> — Government Engineering College, West Champaran (Bettiah, Bihar – 845450)
            </div>
          </div>
          <div>
            Official Portal:{' '}
            <a href="https://www.gecwc.ac.in/" target="_blank" rel="noopener noreferrer">
              https://www.gecwc.ac.in/
            </a>{' '}
            • Gmail Safe Rate: 3s delay (~100–150 mails/day)
          </div>
        </div>
      </footer>
    </>
  );
}
