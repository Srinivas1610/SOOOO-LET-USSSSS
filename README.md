# PayUpBruh 💸

[![Live Web App](https://img.shields.io/badge/Live%20Web%20App-Open%20PayUpBruh-10b981?style=for-the-badge&logo=github)](https://srinivas1610.github.io/SOOOO-LET-USSSSS/)

**🌐 Live Web App:** [https://srinivas1610.github.io/SOOOO-LET-USSSSS/](https://srinivas1610.github.io/SOOOO-LET-USSSSS/)

A high-precision, zero-backend, Splitwise-style web application built with **React**, **Vite**, and **Tailwind CSS**. Designed for instant, frictionless expense splitting with offline-first persistence, in-browser QR screenshot merging, exact paise math, and complete financial reporting.

---

## 🌟 Key Features

### 1. 🎨 Visual Design & Theme (Emerald & Slate)
- **Theme**: Clean dark emerald and slate palette with typography in **Inter** and icons from **Lucide**.
- **Header**: App branding, active Room Name & Room Code badge (e.g. `ROOM-4400`), quick action buttons for switching rooms, sharing QR codes, merging remote ledgers, and recording settlements.
- **Member Balance Cards**: Real-time status cards for each member indicating whether they **"gets back"** (emerald), **"owes"** (rose), or are **"settled up"** (slate), with formatted INR net balances (`+₹...` / `-₹...`).

### 2. 🧮 Exact Paise Math & Splitting Rules
- **Integer Paise Arithmetic**: All transactions and shares are calculated in whole integer paise (1 INR = 100 paise) to eliminate floating-point rounding errors.
- **Fair Remainder Distribution**: Shares are rounded down (`Math.floor`), and leftover paise are distributed one each by largest dropped fraction (with deterministic member-list tie-breaking) to guarantee that the sum of shares always strictly equals the total expense.
- **Zero-Sum Invariant**: Net balance formula:
  $$\text{Net} = \text{Total Paid} - \text{Own Shares} + \text{Settlements Sent} - \text{Settlements Received}$$
  Every recalculation strictly verifies that $\sum \text{Net} = ₹0.00$.
- **Simplified Settle-Up**: A greedy algorithm repeatedly pairs the largest debtor with the largest creditor to minimize the total number of transactions needed to settle all debts.
- **Split Methods**:
  - **Equal**: Checkboxes for participants with live per-person preview.
  - **Exact (₹)**: Individual rupee inputs with live remaining / over-budget validation.
  - **Percent (%)**: Percentage inputs with live 100% validation.
  - **Shares / Weights**: Relative weight inputs with live share preview.

### 3. 📱 In-Browser QR Screenshot Sync & Smart Merge Engine
- **Export as QR Code**: Compresses full room ledger JSON using `lz-string` into a crisp, high-contrast QR code with a one-click PNG download button. Automatically chunks large ledgers into numbered parts (`1/N`, `2/N`).
- **Upload & Merge Screenshot(s)**: Group members can upload or drop one or multiple QR screenshots. Decoded 100% in-browser using `jsQR` with no server upload required.
- **Smart Merge Engine**:
  - Deduplicates identical entries using unique ID + deterministic content hashing.
  - Reconciles members across groups (matches by name/ID).
  - Preserves void states (void status from remote ledgers is respected).
  - Displays a detailed merge preview ("Found X new expenses, Y duplicates skipped") before applying.

### 4. 🗂️ Unique Rooms & Local Persistence
- **1-Click Preset Room**: Preconfigured room for **Mukund, Srinivas, Farhaan, and Harshith** with sample expenses.
- **Custom Rooms**: Create new rooms with custom group names and dynamic member lists.
- **Persistent Storage**: Automatically syncs state to `localStorage` keyed by Room Code (`piltwise_room_ROOM-XXXX`).
- **Shareable URL Hash**: Encodes room state into `#room=CODE&data=...` so anyone can bookmark or share the direct link.

### 5. 📄 Exportable Financial Summary Document
- **Printable Report (PDF)**: Clean, print-styled view (`window.print()`) with `@media print` CSS.
- **Downloadable Markdown (`.md`)**: GitHub-flavored Markdown report with tables, summary overview, settlement instructions, and itemized ledger.
- **Downloadable CSV (`.csv`)**: Multi-section spreadsheet including group overview, member balances, settle-up plan, and full transaction history.
- **Per-Member Detailed Breakdown**: Explicitly explains *why* each member owes or gets back that exact amount, listing every contributing expense and their share.
- **Audit Trail**: Voided entries are struck through with audit timestamps and reasons, ensuring a transparent historical record (no hard deletes).

---

## 🚀 Quick Start & Development

### Prerequisites
- Node.js (v18+ recommended)
- npm or pnpm

### Installation

```bash
# Clone the repository
git clone https://github.com/Srinivas1610/SOOOO-LET-USSSSS.git
cd SOOOO-LET-USSSSS

# Install dependencies
npm install

# Start local development server
npm run dev
```

Visit `http://localhost:5173` in your browser.

### Production Build

```bash
npm run build
```

The production assets will be output to the `dist/` directory with relative base paths (`base: './'`), ready for GitHub Pages or static web hosting.

---

## 🌐 GitHub Pages Deployment

This repository includes a GitHub Actions workflow in `.github/workflows/deploy.yml`.

To deploy live on GitHub Pages:
1. Push code to the `main` branch.
2. In your GitHub repository, go to **Settings** > **Pages**.
3. Under **Build and deployment** > **Source**, select **GitHub Actions**.
4. The workflow will automatically build and publish your site!

---

## 🔒 Privacy & Security

PayUpBruh runs entirely in the browser:
- Zero backend servers or databases.
- Your financial ledgers never leave your device unless you share your QR code or URL.
- All QR decoding and compression happen locally in client JavaScript.

---

## 📄 License

MIT License. Free to use, share, and customize!
