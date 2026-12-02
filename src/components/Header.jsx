'use client';

import React from 'react';
import {
  AlertTriangle,
  XCircle,
  ExternalLink,
  Landmark,
  Briefcase,
} from 'lucide-react';

export default function Header({ backendStatus, isSending }) {
  return (
    <>
      <div className="gec-top-strip">
        <div className="gec-top-strip-inner">
          <div className="gec-top-dept">
            <Landmark size={14} color="#fed7aa" />
            <span>
              Department of Science, Technology &amp; Technical Education, Govt. of Bihar
            </span>
          </div>
          <div className="gec-top-links">
            <span style={{ color: '#cbd5e1' }}>
              AICTE Approved • Affiliated to BEU, Patna
            </span>
            <a
              href="https://www.gecwc.ac.in/"
              target="_blank"
              rel="noopener noreferrer"
              className="gec-top-link"
            >
              gecwc.ac.in <ExternalLink size={12} />
            </a>
          </div>
        </div>
      </div>

      <div className="gec-banner-wrapper">
        <header className="app-header">
          <div className="header-brand">
            <div className="brand-logo-frame">
              <img
                src="/gecwc-logo.png"
                alt="Government Engineering College, West Champaran Logo"
                className="brand-logo-img"
              />
            </div>
            <div>
              <div className="brand-hindi">
                राजकीय अभियंत्रण महाविद्यालय, पश्चिमी चंपारण
              </div>
              <h1 className="brand-title">
                Government Engineering College, West Champaran
              </h1>
              <div className="brand-subtitle-row">
                <span className="brand-tp-pill">
                  <Briefcase size={11} />
                  Training &amp; Placement Cell
                </span>
                <span className="brand-location">
                  Kumarbagh, Bettiah, West Champaran, Bihar – 845450
                </span>
              </div>
            </div>
          </div>

          <div className="header-badges">
            {backendStatus.loading ? (
              <span className="badge badge-neutral">Checking mail server...</span>
            ) : !backendStatus.connected ? (
              <span className="badge badge-danger">
                <XCircle size={14} /> Server Unavailable
              </span>
            ) : backendStatus.configured ? (
              <span className="badge badge-success" title={`Sender: ${backendStatus.gmailUser}`}>
                <span className="status-dot" />
                T&amp;P Mail Ready: {backendStatus.gmailUser}
              </span>
            ) : (
              <span
                className="badge badge-warning"
                title="Configure GMAIL_USER and GMAIL_APP_PASSWORD in .env.local"
              >
                <AlertTriangle size={14} /> Mail Credentials Not Set
              </span>
            )}

            {isSending && (
              <span className="badge badge-info">
                <span className="spin">⏳</span> Sending Campaign...
              </span>
            )}
          </div>
        </header>
      </div>
    </>
  );
}
