# MyWira-Web

A web-based application developed for **Lembaga Tabung Angkatan Tentera (LTAT)**, built with Angular and TypeScript.

---

## Overview

This project consists of two main modules:

- **Admin Panel** — Internal dashboard for LTAT staff to manage and monitor operations
- **Public Portal** — User-facing interface for LTAT members to access services online

---

## Features

### Admin Panel (Internal)
- User & role management
- Withdrawal management (EOS, Hajj, Housing, Education, Voluntary, etc.)
- Contribution management
- E-Appointment management
- Broadcast & announcement management
- SMS & email template configuration
- Reports & activity logs

### Public Portal
- Member registration & login
- Withdrawal application submission
- Contribution tracking
- E-Appointment booking
- Inquiry & support

---

## Tech Stack

| Technology | Usage |
|------------|-------|
| Angular | Frontend framework |
| TypeScript | Programming language |
| REST API | Backend integration |

---

## Getting Started

### Prerequisites
- Node.js (see `.nvmrc` for version)
- Angular CLI

### Installation

```bash
# Clone the repository
git clone https://github.com/sepulrj82-ctrl/sepulrj.git

# Navigate to project folder
cd sepulrj

# Install dependencies
npm install

# Run development server
ng serve
```

Open your browser and navigate to `http://localhost:4200`

---

## Project Structure

```
src/
├── app/
│   ├── @services/     # API services & models
│   ├── @core/         # Core modules & guards
│   └── ...            # Feature modules
├── public/
│   ├── i18n/          # Language files (EN & MS)
│   └── images/        # Static assets
```

---

## Internationalisation

This application supports multiple languages:
- 🇬🇧 English
- 🇲🇾 Bahasa Malaysia

---

## Developer

Developed as part of a frontend development project for **Lembaga Tabung Angkatan Tentera (LTAT)**.
