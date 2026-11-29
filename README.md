# Secure3 System

**Secure3 System** is a modern, local-first cybersecurity web application built with React, TypeScript, Tailwind CSS, the native browser Web Crypto API, and an optional Node.js/Express server-side Google Gemini cybersecurity learning assistant.

## Core Security Modules

### 1. Text Encryption & Decryption
- **Cipher**: AES-256-GCM (authenticated encryption with 128-bit authentication tag)
- **Key Derivation**: PBKDF2-HMAC-SHA256 with **600,000+ iterations** (configurable up to 1,000,000 in Settings)
- **Entropy**: Fresh cryptographically random 16-byte salt and 12-byte IV per operation via `crypto.getRandomValues`
- **Format**: Self-contained versioned armored block (`SECURE3_TEXT` v1) with Additional Authenticated Data (AAD) header binding so ciphertext decrypts reliably across refreshes and sessions while rejecting tampering or wrong passwords
- **Features**: Unicode/emoji support, password visibility toggle, live password strength indicator, copy to clipboard, download `.sec3.txt`, and load encrypted files

### 2. Image Encryption & Decryption
- **Supported Formats**: PNG, JPG, JPEG, WEBP (validated via both extension/MIME and binary file magic bytes)
- **Lossless Binary Processing**: Reads files as raw `ArrayBuffer` bytes via the File API so decrypted images match the original file bit-for-bit (verifiable via displayed SHA-256 checksums)
- **Custom Versioned Binary Format (`.sec3img`)**:
  - Bytes `0..7`: Magic signature `SEC3IMG\0`
  - Byte `8`: Format version (`0x01`)
  - Bytes `9..12`: `Uint32` big-endian JSON header byte length
  - Bytes `13..13+N-1`: UTF-8 JSON metadata (`alg`, `kdf`, `iterations`, `salt`, `iv`, `originalName`, `mimeType`, `originalSize`)
  - Remaining bytes: Raw AES-256-GCM ciphertext + 16-byte authentication tag (with the entire binary prefix bound as AAD)
- **Features**: Drag-and-drop or button upload, live image preview, filename/size/SHA-256 display, processing progress bar, download `.sec3img`, and download reconstructed original image

### 3. Safe Keyboard Activity Tester
- Modern, consent-based educational replacement for the legacy keylogger demonstration concept
- **Strict Safety Guarantees**:
  - No global `window` or `document` keyboard listeners
  - Only observes events inside its single dedicated `<textarea>` while explicitly started by the user
  - No password capture, no background monitoring, no network transmission
- **Features**: Accuracy passage test & free typing mode, WPM/CPM speed, character count, accuracy %, elapsed timer, scoped DOM keystroke event table, Start / Stop / Clear controls

### 4. Security Information, Settings & Optional Gemini Assistant
- Educational guide with custom inline SVG diagrams covering encryption, decryption, AES-256-GCM, PBKDF2, salts, IVs, password security, and keyboard privacy
- Optional server-side Gemini cybersecurity learning assistant (`/api/assistant`) that never receives user plaintexts, passwords, keys, or files; all local tools continue operating independently if the Gemini API is unavailable

---

## Running Locally in VS Code

### Prerequisites
- **Node.js** v20 or newer (`node -v`)
- **npm** v9 or newer (`npm -v`)

### Installation & Setup
1. Open the project folder in **VS Code**.
2. Open the integrated terminal (`Ctrl+\`` or `Cmd+\``) and install dependencies:
   ```bash
   npm install
   ```
3. *(Optional)* To enable the Gemini Cybersecurity Learning Assistant, copy `.env.example` to `.env` and add your server-side Gemini API key:
   ```bash
   cp .env.example .env
   ```
   Edit `.env`:
   ```env
   GEMINI_API_KEY="your-gemini-api-key"
   PORT="3000"
   ```
   *(You can skip this step if you only want local encryption, decryption, and keyboard testing.)*

4. Start the development server:
   ```bash
   npm run dev
   ```
5. Open your browser to **http://localhost:3000**.

### Production Build
```bash
npm run build
NODE_ENV=production npm start
```

### Type Check / Lint
```bash
npm run lint
```

---

## Project Structure

```text
├── server.ts                          # Express + Vite server & /api/assistant route
├── .env.example                       # Environment variable template
├── index.html                         # HTML entry point & typography fonts
├── src/
│   ├── App.tsx                        # Main dashboard shell & hash-synced routing
│   ├── main.tsx                       # React entry point
│   ├── index.css                      # Tailwind CSS v4 theme & base styling
│   ├── components/                    # Sidebar, TopBar, PasswordField, ToastContainer, AssistantDrawer
│   ├── modules/
│   │   ├── TextEncryption/            # Module 1: AES-256-GCM Text Encryption & Decryption
│   │   ├── ImageEncryption/           # Module 2: Binary .sec3img Image Encryption & Decryption
│   │   └── KeyboardTester/            # Module 3: Safe Scoped Keyboard Activity Tester
│   ├── pages/                         # Dashboard, SecurityInfo, About, Settings
│   ├── services/                      # Server-side Gemini assistant client
│   ├── hooks/                         # Local consent-gated state & notification hooks
│   ├── types/                         # Shared TypeScript definitions
│   └── utils/                         # Web Crypto API helpers (cryptoCommon, cryptoText, cryptoImage)
```
