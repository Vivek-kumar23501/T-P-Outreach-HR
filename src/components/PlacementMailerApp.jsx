'use client';

import React, { useState, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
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

  const [resume, setResume] = useState(null);

  // Template fields must always start completely empty (no prefill)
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
      // Keep base64 fallback for stateless serverless platforms (e.g. Vercel) under 4.5MB JSON cap
      if (fileObj.size <= 3.2 * 1024 * 1024) {
        const contentBase64 = await readFileBase64(fileObj);
        resumeAttachmentRef.current = contentBase64
          ? { filename: uploadedResume.filename || fileObj.name, contentBase64 }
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

  const ensureResumeOnServer = async () => {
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
        formData.append('resume', resumeFileRef.current);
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
      return {
        ok: false,
        error: 'Resume PDF is missing on the server. Please upload your Resume PDF again.',
      };
    } catch (err) {
      return { ok: false, error: err.message || 'Unable to verify resume on server.' };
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
    const payload = { to, subject: emailSubject, body: emailBody };
    if (resumeAttachmentRef.current) {
      payload.resumeAttachment = resumeAttachmentRef.current;
    }
    return payload;
  };

  const handleSendTestMail = async (toEmail, testSubject, testBody) => {
    const resumeCheck = await ensureResumeOnServer();
    if (!resumeCheck.ok) {
      return resumeCheck;
    }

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
    const resumeCheck = await ensureResumeOnServer();
    if (!resumeCheck.ok) {
      return;
    }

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

  return (
    <div className="app-container">
      <Header backendStatus={backendStatus} isSending={isSending} />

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

      <div style={{ marginBottom: 24 }}>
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
        hasExcel={Boolean(excelFile && validContacts.length > 0)}
        hasResume={Boolean(resume)}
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

      <footer className="app-footer">
        <p>
          Placement Mailer • Built with Next.js &amp; Nodemailer • Respects Gmail rate limits with a 3-second throttle.
        </p>
      </footer>
    </div>
  );
}
