# SchoolCMS — ifla_cms

**Tech stack:** Next.js 14, Firebase, Tailwind CSS

## Overview
A comprehensive School Management Content Management System supporting robust features like:
- Student Directory & Profiles
- Class and Curriculum Organization
- Teacher Roster Management
- Fee Management & Receipt PDF Generation 
- Global Announcements

## Local Setup Instructions

1. Install dependencies:
   ```bash
   npm install
   ```

2. Environment Variables Checkout:
   An environment file (`.env.local`) is required for this project to connect to Firebase. 
   **Never commit `.env.local` or any private keys to version control.**
   
   Create a `.env.local` file in the root with the following keys:
   
   ```env
   # Firebase Client Config
   NEXT_PUBLIC_FIREBASE_API_KEY=
   NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
   NEXT_PUBLIC_FIREBASE_PROJECT_ID=
   NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
   NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
   NEXT_PUBLIC_FIREBASE_APP_ID=
   
   # Firebase Admin Config (Server-side Only)
   FIREBASE_PROJECT_ID=
   FIREBASE_CLIENT_EMAIL=
   FIREBASE_PRIVATE_KEY=
   ```

3. Run the development server:
   ```bash
   npm run dev
   ```
   Navigate to `http://localhost:3000`.
