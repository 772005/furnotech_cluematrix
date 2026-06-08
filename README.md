<p align="center">
  <img src="public/images/FURNO.ico" alt="FurnoTech Logo" width="80" />
</p>

<h1 align="center">FurnoTech Admin</h1>
<p align="center">
  <strong>Custom Furniture Pricing & Quotation System</strong><br/>
  A modern admin dashboard for real-time furniture cost estimation, material management, and quotation generation.
</p>

<p align="center">
  <img alt="Next.js" src="https://img.shields.io/badge/Next.js-16.2-black?logo=nextdotjs" />
  <img alt="React" src="https://img.shields.io/badge/React-19.2-61DAFB?logo=react" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript" />
  <img alt="Prisma" src="https://img.shields.io/badge/Prisma-5-2D3748?logo=prisma" />
  <img alt="Tailwind CSS" src="https://img.shields.io/badge/Tailwind_CSS-4-38B2AC?logo=tailwindcss" />
  <img alt="License" src="https://img.shields.io/badge/License-Private-red" />
</p>

---

## 📋 Overview

**FurnoTech Admin** is a full-stack Next.js application that replaces a legacy CodeIgniter PHP admin panel for a custom furniture manufacturing business. It provides:

- **Real-Time Cost Calculator** — Material cost, labour, miscellaneous charges, profit margins, and tax computed instantly on every keystroke
- **Master Data Management** — CRUD operations for Materials, Foam Materials, Density grades, Tax rates, and Product templates
- **Custom Product Builder** — Dynamic multi-material form with auto-pricing, foam density calculations, and PDF/Excel export
- **Role-Based Authentication** — Secure login with NextAuth.js supporting both legacy CodeIgniter password hashes and modern bcrypt
- **Print-Ready Quotations** — Professional quotation views optimized for browser printing

---

## 🛠️ Tech Stack

| Layer            | Technology                                                |
| ---------------- | --------------------------------------------------------- |
| **Framework**    | [Next.js 16](https://nextjs.org/) (App Router)           |
| **Language**     | [TypeScript 5](https://www.typescriptlang.org/)           |
| **UI**           | [React 19](https://react.dev/) + [Tailwind CSS 4](https://tailwindcss.com/) |
| **Database ORM** | [Prisma 5](https://www.prisma.io/) (MySQL)               |
| **Auth**         | [NextAuth.js 4](https://next-auth.js.org/) (Credentials) |
| **State**        | [Zustand 5](https://zustand.docs.pmnd.rs/)               |
| **Forms**        | [React Hook Form 7](https://react-hook-form.com/) + [Zod 4](https://zod.dev/) |
| **Data Tables**  | [@tanstack/react-table 8](https://tanstack.com/table)    |
| **Icons**        | [Lucide React](https://lucide.dev/)                       |
| **Export**        | [jsPDF](https://github.com/parallax/jsPDF) + [SheetJS (xlsx)](https://sheetjs.com/) |

---

## 📁 Project Structure

```
furnotech-admin/
├── prisma/
│   └── schema.prisma          # Database schema (6 models)
├── public/
│   ├── images/                # Brand assets & product images
│   └── uploads/               # User-uploaded content
├── src/
│   ├── app/
│   │   ├── (auth)/login/      # Login page
│   │   ├── (dashboard)/
│   │   │   ├── dashboard/     # Overview dashboard
│   │   │   ├── master/        # Material, Tax, Density, Product CRUD
│   │   │   ├── custom-products/ # Product listing & detail views
│   │   │   └── change-password/
│   │   ├── actions/           # Server Actions (auth, CRUD, calculator)
│   │   └── api/               # API routes (auth, materials, products)
│   ├── components/
│   │   ├── calculator/        # Custom product form & calculator
│   │   ├── layout/            # Sidebar, header, navigation
│   │   ├── providers/         # Session provider wrapper
│   │   └── ui/                # Reusable UI (DataTable, Toast, Badge, etc.)
│   ├── lib/
│   │   ├── auth.ts            # NextAuth configuration
│   │   ├── ci-encryption.ts   # Legacy CodeIgniter password verification
│   │   ├── db.ts              # Prisma client singleton
│   │   ├── math.ts            # Core pricing formulas (Golden Formulas)
│   │   └── utils.ts           # Shared utility functions
│   └── store/
│       └── calcStore.ts       # Zustand store for calculator state
├── .env.example               # Required environment variables
├── package.json
├── tsconfig.json
├── next.config.ts
└── postcss.config.mjs
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** ≥ 18.18
- **npm** ≥ 9 (or yarn / pnpm)
- **MySQL** database (local or remote)

### 1. Clone the Repository

```bash
git clone https://github.com/<your-username>/furnotech-admin.git
cd furnotech-admin
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

```bash
cp .env.example .env
```

Edit `.env` with your actual values:

```env
DATABASE_URL="mysql://user:password@host:3306/furnotech"
NEXTAUTH_SECRET="generate-a-strong-secret"
NEXTAUTH_URL="http://localhost:3000"
```

> **Tip:** Generate a secret with `openssl rand -base64 32`

### 4. Set Up the Database

```bash
# Generate the Prisma client
npx prisma generate

# Introspect an existing database (if tables already exist)
npx prisma db pull

# Or push the schema to a fresh database
npx prisma db push
```

### 5. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🌐 Deployment

### Deploy on Vercel (Recommended)

1. Push your code to GitHub
2. Go to [vercel.com/new](https://vercel.com/new) → Import your repository
3. Set the **Root Directory** to `./` (or the subfolder if needed)
4. Add environment variables in the Vercel dashboard:
   - `DATABASE_URL`
   - `NEXTAUTH_SECRET`
   - `NEXTAUTH_URL` → set to your production domain (e.g. `https://furnotech.vercel.app`)
5. Click **Deploy** — Vercel will automatically run `npm install` → `prisma generate` → `next build`

> **Note:** The `postinstall` script in `package.json` automatically runs `prisma generate` during deployment.

### Deploy on Render

1. Push your code to GitHub
2. Go to [render.com](https://render.com) → New **Web Service**
3. Connect your GitHub repository
4. Configure:
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npm run start`
   - **Environment:** Node
5. Add the same environment variables (`DATABASE_URL`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL`)
6. Click **Create Web Service**

### Important Deployment Notes

- ⚠️ **Database:** Your MySQL database must be accessible from the deployment server. Use a cloud MySQL provider (e.g., [PlanetScale](https://planetscale.com/), [Aiven](https://aiven.io/), [Railway](https://railway.app/), or your existing GoDaddy MySQL).
- ⚠️ **NEXTAUTH_URL:** Must match your production domain exactly.
- ⚠️ **NEXTAUTH_SECRET:** Use a unique, strong secret for production — never reuse the development secret.

---

## 🧮 Core Business Logic — The Pricing Formulas

The calculator implements the exact pricing logic from the legacy PHP system:

```
Material Cost   = Σ (Material Price × Quantity)
Labour Cost     = Σ (Labour Charges)
Miscellaneous   = (Material + Labour) × (Misc% / 100)
Margin          = (Material + Labour + Misc) × (Margin% / 100)
Subtotal        = Material + Labour + Misc + Margin
Tax             = Subtotal × (Tax% / 100)
Grand Total     = Subtotal + Tax
```

**Foam Special Case:**
```
Sheet Ratio     = (Density Price / Sheet Size₁) / Sheet Size₂
Foam Volume     = Size₁ × Size₂ × Size₃
Foam Price      = Foam Volume × Sheet Ratio
```

All formulas are centralized in [`src/lib/math.ts`](src/lib/math.ts).

---

## 📦 Available Scripts

| Command           | Description                              |
| ----------------- | ---------------------------------------- |
| `npm run dev`     | Start development server (hot-reload)    |
| `npm run build`   | Generate Prisma client + production build |
| `npm run start`   | Start production server                  |
| `npm run lint`    | Run ESLint checks                        |

---

## 🗄️ Database Schema

The application uses **6 MySQL tables** mapped via Prisma:

| Model             | Table              | Purpose                              |
| ----------------- | ------------------ | ------------------------------------ |
| `User`            | `users`            | Admin authentication                 |
| `Material`        | `material`         | Raw materials with pricing           |
| `FoamMaterial`    | `foam_material`    | Foam-specific dimensions & pricing   |
| `Density`         | `density`          | Foam density grades                  |
| `Tax`             | `taxes`            | Tax rates (e.g., GST)               |
| `Product`         | `products`         | Product templates with default costs |
| `CustomProduct`   | `custom_product`   | Saved quotations / calculations      |

---

## 🔐 Authentication

- **Provider:** NextAuth.js with Credentials provider
- **Legacy Support:** Automatically detects and verifies CodeIgniter-encrypted passwords from the old PHP system
- **Modern Accounts:** New passwords use bcrypt hashing
- **Session:** JWT-based (stateless, no server-side session storage)

---

## 📄 License

This is a **private project**. All rights reserved.

---

<p align="center">
  Built with ❤️ using Next.js · Prisma · Tailwind CSS
</p>
