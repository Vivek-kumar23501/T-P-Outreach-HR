import './globals.css';

export const metadata = {
  title: 'Training & Placement Cell | GEC West Champaran — HR Outreach Portal',
  description:
    'Official Placement Mailer portal for Training & Placement Cell, Government Engineering College, West Champaran (Bettiah, Bihar).',
  icons: {
    icon: '/gecwc-logo.png',
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
