'use client';

import { useAuth } from '@/context/AuthContext';
import { useRouter, usePathname } from 'next/navigation';
import { useEffect } from 'react';
import Sidebar from '@/components/Sidebar';
import Topbar from '@/components/Topbar';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  const pathname = usePathname();

  useEffect(() => {
    // Bypass auth redirect if on the seed page
    if (pathname === '/seed') return;

    if (!loading && !user) {
      router.push('/login');
    }
  }, [user, loading, router, pathname]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  // Allow unauthenticated render for /seed so it can do its own logic
  if (!user && pathname !== '/seed') return null; // Will redirect

  return (
    <div className="flex h-screen bg-[#0f172a] text-slate-100 overflow-hidden w-full selection:bg-indigo-500/30 selection:text-white">
      <Sidebar />
      <div className="flex flex-col flex-1 w-full overflow-hidden">
        <Topbar />
        <main className="flex-1 overflow-y-auto w-full relative">
          <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 via-transparent to-transparent pointer-events-none"></div>
          {children}
        </main>
      </div>
    </div>
  );
}
