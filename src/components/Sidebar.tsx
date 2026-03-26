'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { auth } from '@/lib/firebase';
import { signOut } from 'firebase/auth';
import { 
  LayoutDashboard, 
  GraduationCap, 
  Users, 
  BookOpen, 
  Megaphone, 
  Wallet, 
  LogOut 
} from 'lucide-react';

export default function Sidebar() {
  const pathname = usePathname();
  const { user, role } = useAuth();

  const links = [
    { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { name: 'Students', href: '/students', icon: GraduationCap },
    { name: 'Teachers', href: '/teachers', icon: Users },
    { name: 'Classes', href: '/classes', icon: BookOpen },
    { name: 'Announcements', href: '/announcements', icon: Megaphone },
    { name: 'Fees', href: '/fees', icon: Wallet },
  ];

  const handleLogout = async () => {
    await signOut(auth);
  };

  return (
    <div className="w-60 bg-[#0f172a] border-r border-slate-700/40 px-3 py-4 flex flex-col h-full transition-all shrink-0">
      {/* Brand / Logo Area */}
      <div className="flex items-center gap-3 mb-8 px-2">
        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-md">
          <GraduationCap className="w-4 h-4 text-white" />
        </div>
        <div>
          <h1 className="text-base font-bold text-white tracking-tight leading-none mb-1">SchoolCMS</h1>
          <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-widest leading-none">Management Portal</p>
        </div>
      </div>
      
      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto custom-scrollbar">
        <div className="text-[10px] font-semibold uppercase tracking-widest text-slate-500 mb-3 px-3">Menu</div>
        <ul className="space-y-1 relative">
          {links.map((link) => {
            const isActive = pathname.startsWith(link.href);
            const Icon = link.icon;
            
            return (
              <li key={link.name} className="relative">
                {isActive && (
                  <div className="absolute left-0 w-0.5 h-6 bg-indigo-400 rounded-r-full top-1/2 -translate-y-1/2 z-10"></div>
                )}
                <Link
                  href={link.href}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 relative ${
                    isActive
                      ? 'bg-indigo-600/20 text-white'
                      : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
                  }`}
                >
                  <Icon className={`w-[18px] h-[18px] shrink-0 ${isActive ? 'text-indigo-400' : ''}`} />
                  {link.name}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* User Profile + Logout */}
      <div className="mt-auto border-t border-slate-700/50 pt-3 mb-2 flex flex-col gap-2">
        <div className="flex items-center gap-3 px-2 py-1">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-sm font-bold shadow-md shrink-0">
            {user?.email?.charAt(0).toUpperCase() || 'U'}
          </div>
          <div className="flex-1 min-w-0 pr-2">
            <p className="text-xs font-medium text-slate-300 truncate max-w-[120px]">{user?.email}</p>
            <div className="inline-block mt-0.5">
              <span className="bg-indigo-500/20 text-indigo-400 text-[10px] px-2 py-0.5 rounded-full capitalize font-medium">
                {role || 'User'}
              </span>
            </div>
          </div>
        </div>
        
        <button 
          onClick={handleLogout}
          className="flex items-center gap-2 w-full px-3 py-2 rounded-xl text-red-400 text-sm font-medium hover:bg-red-500/10 transition-all duration-150 text-left"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          Sign Out
        </button>
      </div>
    </div>
  );
}
