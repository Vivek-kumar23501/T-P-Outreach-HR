# 🎓 GEC West Champaran — Training & Placement Cell Mailer (Next.js)

Official HR Outreach & Placement Invitation Portal styled after **[Government Engineering College, West Champaran](https://www.gecwc.ac.in/)** (Bettiah, Bihar), built with **Next.js (App Router)**, **Nodemailer (Gmail SMTP)**, and **SheetJS (`xlsx`)**.

---

## 🌟 Features

- **Institutional GECWC Theme**:
  - Deep Navy (`#0b2c59`) & Gold (`#d97706`) palette inspired by `gecwc.ac.in`, featuring the college crest banner, DSTTE Bihar / AICTE / BEU Patna institutional header, and bilingual college identity.

- **Excel Sheet Parsing in Browser (`.xlsx`, `.xls`, `.csv`)**:
  - Automatically reads the first sheet and detects `Company | Email | HRName` headers (case-insensitive & trimmed).
  - Defaults missing or empty `HRName` to **"Hiring Manager"**.
  - Automatically flags and skips **invalid email addresses** (`Skipped: invalid email`).
  - Automatically detects and skips **duplicate emails** (`Skipped: duplicate`).
  - Displays a clean preview table with real-time status badges and Excel report export.

- **Optional Document / Placement Brochure Upload**:
  - Supports **PDF, DOC, and DOCX** files (maximum **5 MB**).
  - **100% Optional**: Attach a Placement Brochure / Invitation Letter if desired, or skip to send text-only emails directly.

- **Dynamic Template Editor**:
  - Starts completely empty (no default/prefilled template) so the T&P Cell always writes or pastes its own message.
  - Interactive placeholder insertion for `{{company}}` and `{{hr}}`.
  - Live preview using the first valid row of your Excel sheet (shown only when subject or message is non-empty).

- **Safety & Rate Limiting Controls**:
  - **Readiness Checklist**: `"Send test mail"` and `"Send to all HRs"` stay disabled until Excel contacts, Email Subject, and Email Message are provided (document attachment is optional).
  - **Send Test Mail**: Sends one sample email to your own inbox using row 1's data.
  - **Confirmation Dialog**: Shows exact email count, excluded skipped rows, attachment status, and estimated duration before sending.
  - **3-Second Throttle**: Waits 3 seconds between emails to avoid Gmail spam flags.
  - **Instant Stop & Resume**: Stop button immediately halts the sending loop.
  - **Retry Failed Rows**: Retry only the rows that failed without re-sending to already delivered contacts.

---

## 📂 Project Structure

```text
placement-mailer/
├── public/
│   ├── sample_placement_contacts.xlsx   # Sample contacts workbook
│   └── sample_resume.pdf                # Sample resume PDF
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── resume/route.js          # GET, POST (PDF max 5MB), DELETE /api/resume
│   │   │   ├── send-one/route.js        # POST /api/send-one (Nodemailer Gmail SMTP)
│   │   │   └── status/route.js          # GET /api/status (env & resume health check)
│   │   ├── globals.css                  # Responsive UI styles
│   │   ├── layout.jsx                   # Root layout with Google Fonts
│   │   └── page.jsx                     # Main Next.js entry page
│   ├── components/
│   │   ├── PlacementMailerApp.jsx       # Main orchestrator & 3-second sending loop
│   │   ├── Header.jsx                   # App bar with live Gmail & server status
│   │   ├── ExcelUploader.jsx            # Drag-and-drop browser Excel parser
│   │   ├── ResumeUploader.jsx           # PDF uploader (max 5MB)
│   │   ├── TemplateEditor.jsx           # Subject & body editor with placeholders & preview
│   │   ├── SendControls.jsx             # Validation checklist, test mail, stop & retry
│   │   ├── ContactsTable.jsx            # Real-time status table with search & Excel export
│   │   ├── TestMailModal.jsx            # Test email dialog
│   │   └── ConfirmSendModal.jsx         # Pre-send confirmation modal
│   ├── lib/
│   │   └── resumeStore.js               # Server-side uploads/ persistence helper
│   └── utils/
│       ├── excelParser.js               # SheetJS browser parser & sample generator
│       └── templateHelper.js            # {{company}}/{{hr}} replacer & email validator
├── uploads/                             # Uploaded resume PDFs (ignored by git)
│   └── .gitkeep
├── .env.example                         # Environment template
├── .gitignore                           # Ignores .env*, .next/, node_modules/, uploads/*
├── jsconfig.json                        # Path alias (@/* -> ./src/*)
├── next.config.mjs                      # Next.js configuration
├── package.json                         # Unified Next.js + Nodemailer + XLSX dependencies
├── sample_placement_contacts.xlsx       # Sample Excel file in root
├── sample_resume.pdf                    # Sample Resume PDF in root
└── README.md                            # Setup & usage documentation
```

---

## 🚀 Step-by-Step Run Instructions

### Prerequisites
- **Node.js** (v18.x or newer)
- **A Gmail Account** with **2-Step Verification enabled**

---

### Step 1: Set Up Gmail App Password

> [!IMPORTANT]
> **Do NOT use your normal Gmail account password.** Google requires a 16-character **App Password** for SMTP access.

1. Go to your [Google Account](https://myaccount.google.com/) → **Security**.
2. Under **"How you sign in to Google"**, turn **2-Step Verification** **ON**.
3. Open [App Passwords](https://myaccount.google.com/apppasswords).
4. Enter an app name (e.g., `Placement Mailer`) and click **Create**.
5. Copy the **16-character password** (e.g. `abcd efgh ijkl mnop`).

---

### Step 2: Configure Environment Variables

Copy `.env.example` to `.env.local` in the project root:

```powershell
Copy-Item .env.example .env.local
```

Open `.env.local` and fill in your credentials:

```env
GMAIL_USER=your_email@gmail.com
GMAIL_APP_PASSWORD=abcd efgh ijkl mnop
SENDER_NAME=Your Full Name
```

---

### Step 3: Install Dependencies

```bash
npm install
```

---

### Step 4: Start the Next.js Application

With Next.js, both the UI and API routes run together in a **single server**:

```bash
npm run dev
```

Open **[http://localhost:3000](http://localhost:3000)** in your browser.

For production build & start:
```bash
npm run build
npm start
```

---

## ☁️ Deploy on Vercel

This Next.js app is configured for stateless Vercel Serverless Functions (`/tmp` storage + client fallback attachment):

1. Push your code to GitHub (`.env.local` and `uploads/*.pdf` are already gitignored).
2. Go to [vercel.com](https://vercel.com) → **Add New Project** → import your repository (`placement-mailer-`).
3. Keep Framework Preset as **Next.js** and Root Directory as `./`.
4. Under **Environment Variables**, add:
   - `GMAIL_USER` = your Gmail address
   - `GMAIL_APP_PASSWORD` = your 16-character Google App Password
   - `SENDER_NAME` = your display name
5. Click **Deploy**.

> [!NOTE]
> Vercel Serverless Functions have a **4.5 MB** HTTP request body limit, so for Vercel deployments keep your resume PDF under **~3 MB** (standard 1–2 page resumes are typically 100 KB–1 MB).

---

## ⚠️ Important Note on Gmail Limits

> [!WARNING]
> Personal Gmail accounts have a hard limit of ~500 emails per 24 hours, but for cold outreach:
> - **Keep daily volume under ~100–150 emails per day** to protect your sender reputation and avoid spam flags or temporary blocks.
> - The built-in **3-second delay** between emails helps prevent rapid SMTP burst detection.
