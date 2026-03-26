'use client';

import { useEffect, useState, useRef } from 'react';
import { collection, getCountFromServer } from 'firebase/firestore';
import { db } from '@/lib/firebase';

// Hook for counting up animation
function useCountUp(end: number, duration: number = 2000) {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setInView(true);
      },
      { threshold: 0.1 }
    );
    
    const currentRef = ref.current;
    if (currentRef) observer.observe(currentRef);
    return () => { if (currentRef) observer.unobserve(currentRef); };
  }, []);

  useEffect(() => {
    let startTime: number | null = null;
    let animationFrame: number;

    const step = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      const easeProgress = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      setCount(Math.floor(easeProgress * end));

      if (progress < 1) {
        animationFrame = requestAnimationFrame(step);
      }
    };

    if (inView) {
      animationFrame = requestAnimationFrame(step);
    }

    return () => cancelAnimationFrame(animationFrame);
  }, [inView, end, duration]);

  return { count, ref };
}

interface StatCardProps {
  title: string;
  value: number;
  colorClass: string;
  shadowClass: string;
  icon: string;
  delay: string;
}

function StatCard({ title, value, colorClass, shadowClass, icon, delay }: StatCardProps) {
  const { count, ref } = useCountUp(value);
  
  return (
    <div 
      ref={ref} 
      className={`relative p-6 rounded-2xl overflow-hidden shadow-xl ${shadowClass} saas-card-hover group border border-white/10 animate-slide-up ${delay}`}
    >
      <div className={`absolute inset-0 bg-gradient-to-br ${colorClass} opacity-80 group-hover:opacity-100 transition-opacity duration-300`}></div>
      <div className="absolute -top-10 -right-10 w-32 h-32 bg-white opacity-5 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-500"></div>
      
      <div className="relative z-10">
        <div className="flex justify-between items-start mb-6">
          <h3 className="text-xs font-bold text-white/80 uppercase tracking-widest">{title}</h3>
          <div className="text-2xl bg-black/20 p-2 rounded-xl backdrop-blur-sm group-hover:scale-110 transition-transform">{icon}</div>
        </div>
        <p className="text-4xl md:text-5xl font-extrabold text-white drop-shadow-md">{count}</p>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const [stats, setStats] = useState({
    students: 0,
    teachers: 0,
    classes: 0,
    announcements: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchStats() {
      try {
        const [studentsSnap, teachersSnap, classesSnap, announcementsSnap] = await Promise.all([
          getCountFromServer(collection(db, 'students')),
          getCountFromServer(collection(db, 'teachers')),
          getCountFromServer(collection(db, 'classes')),
          getCountFromServer(collection(db, 'announcements')),
        ]);
        setStats({
          students: studentsSnap.data().count,
          teachers: teachersSnap.data().count,
          classes: classesSnap.data().count,
          announcements: announcementsSnap.data().count,
        });
      } catch (err) {
        console.error("Error fetching stats:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchStats();
  }, []);

  const statCards = [
    { title: 'Total Students', value: stats.students, colorClass: 'from-indigo-600 to-violet-600', shadowClass: 'shadow-indigo-500/20', icon: '👨‍🎓', delay: 'delay-100' },
    { title: 'Total Teachers', value: stats.teachers, colorClass: 'from-cyan-600 to-blue-600', shadowClass: 'shadow-cyan-500/20', icon: '👨‍🏫', delay: 'delay-200' },
    { title: 'Active Classes', value: stats.classes, colorClass: 'from-emerald-500 to-teal-600', shadowClass: 'shadow-emerald-500/20', icon: '🏫', delay: 'delay-300' },
    { title: 'Announcements', value: stats.announcements, colorClass: 'from-amber-500 to-orange-600', shadowClass: 'shadow-amber-500/20', icon: '📢', delay: 'delay-400' },
  ];

  if (loading) {
    return (
      <div className="dashboard-page">
        <div className="mb-8">
          <h1 className="heading-primary">Dashboard Overview</h1>
          <p className="text-muted mt-2">Loading latest statistics...</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-slate-800/50 backdrop-blur-sm p-6 rounded-2xl shadow-sm animate-pulse border border-slate-700/50 h-36">
              <div className="h-4 bg-slate-700 rounded w-1/2 mb-6"></div>
              <div className="h-10 bg-slate-700 rounded w-1/3"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-page relative">
      <div className="mb-10 animate-fade-in">
        <h1 className="heading-primary">
          <div className="flex items-center gap-3">
            <div className="w-1.5 h-8 bg-indigo-500 rounded-full shadow-[0_0_10px_rgba(99,102,241,0.8)]"></div>
            Dashboard Overview
          </div>
        </h1>
        <p className="text-muted mt-2 ml-4">Real-time statistics and insights from your organization.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((card) => (
          <StatCard key={card.title} {...card} />
        ))}
      </div>
    </div>
  );
}
