'use client';

import { useAuth } from '@/context/AuthContext';
import { useEffect, useState } from 'react';

export default function Topbar() {
  const { role } = useAuth();
  const [greeting, setGreeting] = useState('Good morning');
  const [dateStr, setDateStr] = useState('');

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 12) setGreeting('Good morning');
    else if (hour < 17) setGreeting('Good afternoon');
    else setGreeting('Good evening');

    const options: Intl.DateTimeFormatOptions = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    setDateStr(new Date().toLocaleDateString('en-US', options));
  }, []);

  return (
    <header className="h-20 bg-[#0f172a]/80 backdrop-blur-md border-b border-[#334155] flex items-center justify-between px-8 z-10 sticky top-0 shadow-sm">
      <div className="flex flex-col animate-fade-in">
        <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
          {greeting}, <span className="text-indigo-400 capitalize">{role || 'Admin'}</span> <span className="animate-bounce origin-bottom-right delay-200">👋</span>
        </h2>
        <p className="text-xs text-slate-400 font-medium">{dateStr}</p>
      </div>

      <div className="flex items-center gap-5">
        {/* Global Search Mockup */}
        <div className="hidden md:flex items-center bg-slate-800 border border-slate-700 rounded-xl px-3 py-1.5 focus-within:ring-2 focus-within:ring-indigo-500/30 focus-within:border-indigo-500 transition-all w-64">
          <svg className="w-4 h-4 text-slate-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
          <input type="text" placeholder="Search anything..." className="bg-transparent border-none outline-none text-sm text-white placeholder-slate-500 w-full" />
          <div className="flex gap-1 ml-2">
            <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-semibold text-slate-400 bg-slate-700/50 border border-slate-600 rounded">⌘</kbd>
            <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-semibold text-slate-400 bg-slate-700/50 border border-slate-600 rounded">K</kbd>
          </div>
        </div>

        {/* Notif Bell */}
        <button className="relative p-2 text-slate-400 hover:text-white transition-colors saas-card-hover rounded-full hover:bg-slate-800">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>
          <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-red-500 border-2 border-[#0f172a] rounded-full animate-pulse"></span>
        </button>

      </div>
    </header>
  );
}
