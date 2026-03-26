---
name: school_cms_development
description: Reference skill and project documentation for building the School CMS project using Next.js 14 and Firebase
---

# School CMS Project Reference

## 1. PROJECT OVERVIEW

**Purpose:** A Content Management System (CMS) designed to manage students, teachers, classes, and announcements.  
**Tech Stack:**

- **Framework:** Next.js 14 (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS
- **Backend/BaaS:** Firebase (Authentication, Firestore, Storage)

## 2. FIREBASE SETUP

### Project Creation Steps

1. Navigate to the Firebase Console and create a new project.
2. Enable **Authentication** (Email/Password provider).
3. Enable **Firestore Database** (start in test mode for development, then update rules).
4. Enable **Cloud Storage** for file and photo uploads.

### Environment Variables Required

Create a `.env.local` file with the following keys:

```env
NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_auth_domain
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_storage_bucket
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id
```

### Firebase Config Pattern (`firebase.ts`)

```typescript
import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

// Singleton initialization pattern
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
```

### Firestore Security Rules

```text
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      // Basic authenticated access rule
      allow read, write: if request.auth != null;
    }
  }
}
```

## 3. PROJECT STRUCTURE

```text
src/
├── app/
│   ├── (auth)/
│   │   ├── login/
│   │   │   └── page.tsx
│   │   └── register/
│   │       └── page.tsx
│   ├── (dashboard)/
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   ├── students/
│   │   ├── teachers/
│   │   ├── classes/
│   │   └── announcements/
│   ├── layout.tsx
│   └── globals.css
├── components/
│   ├── ui/
│   ├── Sidebar.tsx
│   └── Topbar.tsx
├── context/
│   └── AuthContext.tsx
└── lib/
    └── firebase.ts
```

## 4. FIRESTORE COLLECTIONS SCHEMA

- **students:** `name`, `grade`, `email`, `phone`, `photoURL`
- **teachers:** `name`, `subject`, `email`, `phone`, `joinDate`
- **classes:** `className`, `teacherName`, `schedule`, `room`, `capacity`
- **announcements:** `title`, `body`, `createdAt`, `priority`
- **users:** `uid`, `role` (admin | teacher | student)

## 5. AUTH PATTERN

### AuthContext (`AuthContext.tsx`)

```typescript
'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth, db } from '@/lib/firebase';
import { doc, getDoc } from 'firebase/firestore';

interface AuthContextType {
  user: User | null;
  role: string | null;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType>({ user: null, role: null, loading: true });

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
        if (userDoc.exists()) {
          setRole(userDoc.data().role);
        }
      } else {
        setRole(null);
      }
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  return (
    <AuthContext.Provider value={{ user, role, loading }}>
      {!loading && children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
```

### Protected Layout Redirect Logic

In `app/(dashboard)/layout.tsx`:

```typescript
'use client';

import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import Sidebar from '@/components/Sidebar';
import Topbar from '@/components/Topbar';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [user, loading, router]);

  if (loading || !user) return <div>Loading...</div>;

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-gray-900 overflow-hidden">
      <Sidebar />
      <div className="flex flex-col flex-1">
        <Topbar />
        <main className="flex-1 overflow-y-auto p-8">{children}</main>
      </div>
    </div>
  );
}
```

## 6. CRUD PATTERN

Example using standard Firestore functions and pagination:

```typescript
import {
  collection,
  addDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  doc,
  query,
  orderBy,
  limit,
  startAfter,
} from "firebase/firestore";
import { db } from "@/lib/firebase";

// Add Item
await addDoc(collection(db, "students"), { name: "John Doe", grade: "10th" });

// Client-side Setup for Pagination Cursor
// let lastVisible: any = null;

// Read / Initial Load
const q = query(collection(db, "students"), orderBy("name"), limit(10));
const snapshot = await getDocs(q);
const lastVisibleDocument = snapshot.docs[snapshot.docs.length - 1]; // Set this to state

// Load Next Page
const nextQ = query(
  collection(db, "students"),
  orderBy("name"),
  startAfter(lastVisibleDocument),
  limit(10),
);
```

## 7. FEATURES CHECKLIST

- [ ] Login/Register with Firebase Auth
- [ ] Dashboard with stat cards
- [ ] Students CRUD + photo upload (Firebase Storage)
- [ ] Teachers CRUD
- [ ] Classes CRUD with capacity badge
- [ ] Announcements with priority badges
- [ ] Role-based sidebar visibility
- [ ] Search + filter (client-side)
- [ ] Firestore pagination
- [ ] Dark mode with localStorage
- [ ] Deployment to Vercel with env vars

## 8. DEPLOYMENT

### Configuration Files

**vercel.json**

```json
{
  "buildCommand": "npm run build",
  "devCommand": "npm run dev",
  "installCommand": "npm install"
}
```

**next.config.js**

```javascript
/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    domains: ["firebasestorage.googleapis.com"],
  },
};
module.exports = nextConfig;
```

**Vercel Dashboard Context**
Ensure that all `NEXT_PUBLIC_FIREBASE_*` variables are explicitly set within the Vercel project's settings page under the "Environment Variables" section before triggering a production deployment.

## 9. PLATFORM NOTE

**Antigravity Collaboration**
This project is deployed and actively managed using the Antigravity AI coding assistant. Whenever the assistant is initiating a new feature or making broad infrastructural changes, they should refer directly back to this SKILL.md document to guarantee architectural alignment and consistency with the pre-established Next.js & Firebase conventions.
