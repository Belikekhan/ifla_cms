# CMS School Management - Project Overview

## 1. Project Summary
- **Purpose**: A comprehensive School Management Content Management System (CMS) designed to manage students, teachers, classes, and announcements.
- **Tech Stack**: Next.js 14 (App Router), React 18, Tailwind CSS, Firebase (Firestore, Authentication, Storage).
- **Deployment Target**: Vercel (as optimized for in `README.md`).
- **Environment Setup**: Configured via `.env.local` for Firebase environment variables (`NEXT_PUBLIC_FIREBASE_API_KEY`, etc.).

## 2. Directory Map
- `src/app/`: Next.js App Router root containing all page routes and API endpoints. Contains `(auth)` and `(dashboard)` route groups for layout separation.
- `src/components/`: Reusable UI components (e.g., `Sidebar.tsx`, `Topbar.tsx`).
- `src/context/`: Contains React Context definitions (e.g., `AuthContext.tsx`).
- `src/lib/`: Library files and configurations, including `firebase.ts` for Firebase initialization and `seedAdmin.ts` for database seeding.
- `firebase/` (Root): Contains `firestore.rules` for database security rules.
- **Naming Conventions**: 
  - Components: `PascalCase.tsx` (`Sidebar.tsx`, `Topbar.tsx`).
  - Next.js Pages: `page.tsx`, `layout.tsx` (standard Next.js conventions).
  - Lib / Contexts: `camelCase.ts` or `PascalCase.tsx` depending on export.

## 3. Firebase Architecture
- **Firestore Collections & Data Models**:
  - `users`: Stores user roles (e.g., `role: "admin"`). Tied to Firebase Auth UID.
  - `students`: `name`, `grade` (Class 1-10), `fatherName`, `address`, `rollNumber`, `phone`.
  - `teachers`: `name`, `subject`, `email`, `phone`, `joinDate`.
  - `classes`: `classNumber`, `section`, `fees`, `subjects` (Array), `teacherAssignments` (Array of objects linking subjects to teacher IDs).
  - `announcements`: `title`, `body`, `createdAt`, `priority` (Low, Medium, High).
- **Auth Setup**: Firebase Email/Password Authentication. `AuthContext` determines the global user role by fetching from the `users` collection. Currently configured for `admin` access based on Firestore rules.
- **Storage Bucket**: Firebase Storage is initialized in `src/lib/firebase.ts`, but it is currently **unused** (no profile images or documents are currently uploaded in the existing logic).

## 4. Pages & Routes Inventory

| Route Path | Purpose / Renders | Auth Protection |
| :--- | :--- | :--- |
| `/` | Landing/Root Page | Public |
| `/login` | Authentication handling and sign-in | Public |
| `/dashboard` | Dashboard overview with animated statistic cards | Protected (Auth required) |
| `/students` | Directory and CRUD operations for students | Protected |
| `/teachers` | Directory and CRUD operations for teachers | Protected |
| `/classes` | UI to assemble classes and assign teachers to subjects | Protected |
| `/announcements` | System-wide notices with priority levels | Protected |
| `/seed` | Dev-only route to seed the initial Admin account | Public (Dev Only) |
| `/api/teachers-by-subjects`| API endpoint to fetch teachers by department | Public / Internal API |

## 5. Component Inventory
| Component Name | Description | Used In |
| :--- | :--- | :--- |
| `Sidebar` | Side navigation menu with links to dashboard sections and logout functionality. | `(dashboard)/layout.tsx` |
| `Topbar` | Top navigation bar displaying user greeting, role, date, and UI mockups for search. | `(dashboard)/layout.tsx` |
| `AuthContext` | Global wrapper supplying `user`, `role`, and `loading` state to the app. | `src/app/layout.tsx` |

## 6. State Management & Data Flow
- **Global State**: Managed via React Context API (`AuthContext.tsx`), exposing `user`, `role`, and `loading` status globally.
- **Data Fetching Flow**: Client-side data fetching directly in the React components utilizing the Firebase Web SDK (`getDocs`, `onAuthStateChanged`). Data is fetched in `useEffect` hooks. For counting stats in the dashboard, `getCountFromServer` is used to load aggregate data efficiently. Wait states (`loading` booleans) manage UI loaders securely.
- **Server-Side API**: There is an API route (`/api/teachers-by-subjects`) used to fetch teacher subsets via Next.js Route Handlers.

## 7. Key Features Implemented

| Feature | Status | Notes |
| :--- | :--- | :--- |
| **Authentication Flow** | ✅ Complete | Login and global protected routing implemented. |
| **Student Directory** | ✅ Complete | Full CRUD operations for student records. |
| **Teacher Roster** | ✅ Complete | Full CRUD operations for teacher profiles. |
| **Class Management** | ✅ Complete | Ability to assemble classes, set fees, bind subjects to teachers. |
| **Announcements** | ✅ Complete | Priority-based announcements system. |
| **Dashboard Stats** | ✅ Complete | Aggregate dashboard metrics and dynamic greeting. |
| **Attendance Tracking** | ❌ Pending | Not yet implemented. |
| **Grades / Exams** | ❌ Pending | Not yet implemented. |
| **Fee Collection**| ⚠️ Partial | Class fees are defined, but transaction tracking is missing. |

## 8. Naming Conventions & Code Patterns
- **Form State Pattern**: Forms use a consolidated `formData` state object with strongly-typed interfaces for their specific data model.
- **Firebase Query Pattern**: All CRUD logic uses the latest modular Firebase Web SDK v9+ methodology (e.g. `query(collection(db, 'name'), orderBy('field'))`).
- **Styling**: Relies heavily on Tailwind CSS with a SaaS-centric theme using custom utility classes (`btn-primary`, `saas-card`, `saas-input`). 
- **Component File Structure**: Client components use the `'use client';` directive to specify browser execution, typical for Firebase SDK consumption in Next.js App Router architectures.

## 9. Open Items / Dev Notes
- **Critical Security Warning**: `src/app/(dashboard)/seed/page.tsx` needs to be completely deleted before production deployment.
- **Firestore Rules Insecure**: The `firestore.rules` currently allows `read, write: if request.auth != null;` for `students`, `teachers`, `classes`, and `announcements`. This should be tightened to restrict writes to `admin` roles only.
- **Unused Firebase Storage**: The storage bucket is active in the init script, but file uploads (e.g., student avatars, assignment docs) are missing.
- **Mockup UI Elements**:
  - The search bar in `Topbar.tsx` is static HTML and does not function.
  - The notification bell in `Topbar.tsx` is a visual mockup.
- **Hardcoded Values**: The `SUBJECT_LIST` in `classes/page.tsx` uses hardcoded placeholders ("Subject 1", "Subject 2"). These should likely be fetched from a central database configuration or environment variables.
