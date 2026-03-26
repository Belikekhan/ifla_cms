'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';

// Hook for counting up animation when in view
function useCountUp(end: number, duration: number = 2000) {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
        }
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
      // easeOutExpo curve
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

function StatCard({ label, value, icon }: { label: string, value: number, icon: string }) {
  const { count, ref } = useCountUp(value);
  
  return (
    <div ref={ref} className="flex flex-col items-center justify-center p-6 bg-white dark:bg-gray-800 rounded-2xl shadow-lg border border-gray-100 dark:border-gray-700 hover:-translate-y-1 transition-transform duration-300">
      <div className="text-4xl mb-4">{icon}</div>
      <div className="text-4xl font-extrabold text-[#1e3a8a] dark:text-blue-400 mb-2">{count}{value > 1000 ? '+' : ''}</div>
      <div className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">{label}</div>
    </div>
  );
}

export default function LandingPage() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
      // Auto-close mobile menu on scroll
      if (window.scrollY > 10 && isMobileMenuOpen) setIsMobileMenuOpen(false);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [isMobileMenuOpen]);

  const toggleMenu = () => setIsMobileMenuOpen(!isMobileMenuOpen);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 font-sans selection:bg-[#fbbf24] selection:text-[#1e3a8a] scroll-smooth">
      {/* 1. NAVBAR */}
      <nav className={`fixed w-full z-50 transition-all duration-300 ${isScrolled ? 'bg-white/90 dark:bg-gray-900/90 backdrop-blur-md shadow-md py-3' : 'bg-transparent py-5'}`}>
        <div className="max-w-7xl mx-auto px-6 flex justify-between items-center">
          <div className="flex items-center gap-2 cursor-pointer">
            <div className="w-8 h-8 rounded-lg bg-[#1e3a8a] text-white flex items-center justify-center font-bold text-xl">S</div>
            <span className={`text-xl font-bold tracking-tight ${isScrolled ? 'text-[#1e3a8a] dark:text-white' : 'text-[#1e3a8a] dark:text-white'}`}>
              SchoolCMS
            </span>
          </div>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-8">
            <a href="#features" className={`text-sm font-semibold transition-colors hover:text-[#fbbf24] ${isScrolled ? 'text-gray-600 dark:text-gray-300' : 'text-gray-700 dark:text-gray-200'}`}>Features</a>
            <a href="#how-it-works" className={`text-sm font-semibold transition-colors hover:text-[#fbbf24] ${isScrolled ? 'text-gray-600 dark:text-gray-300' : 'text-gray-700 dark:text-gray-200'}`}>How it Works</a>
            <a href="#testimonials" className={`text-sm font-semibold transition-colors hover:text-[#fbbf24] ${isScrolled ? 'text-gray-600 dark:text-gray-300' : 'text-gray-700 dark:text-gray-200'}`}>Testimonials</a>
          </div>

          <div className="hidden md:block">
            <Link href="/login" className="px-6 py-2.5 bg-[#1e3a8a] hover:bg-blue-800 text-white text-sm font-semibold rounded-full shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all">
              Login
            </Link>
          </div>

          {/* Mobile Nav Toggle */}
          <button className="md:hidden text-[#1e3a8a] dark:text-white p-2" onClick={toggleMenu}>
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {isMobileMenuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>

        {/* Mobile Menu */}
        {isMobileMenuOpen && (
          <div className="absolute top-full left-0 w-full bg-white dark:bg-gray-800 shadow-xl border-t border-gray-100 dark:border-gray-700 md:hidden flex flex-col p-4 animate-in slide-in-from-top-2 duration-200">
            <a href="#features" onClick={toggleMenu} className="py-3 px-4 text-gray-800 dark:text-white font-medium hover:bg-blue-50 dark:hover:bg-gray-700 rounded-lg">Features</a>
            <a href="#how-it-works" onClick={toggleMenu} className="py-3 px-4 text-gray-800 dark:text-white font-medium hover:bg-blue-50 dark:hover:bg-gray-700 rounded-lg">How it Works</a>
            <a href="#testimonials" onClick={toggleMenu} className="py-3 px-4 text-gray-800 dark:text-white font-medium hover:bg-blue-50 dark:hover:bg-gray-700 rounded-lg">Testimonials</a>
            <Link href="/login" onClick={toggleMenu} className="mt-4 px-4 py-3 bg-[#1e3a8a] text-white text-center font-bold rounded-lg shadow-md">
              Login to Dashboard
            </Link>
          </div>
        )}
      </nav>

      {/* 2. HERO SECTION */}
      <section className="relative pt-32 pb-20 lg:pt-48 lg:pb-32 overflow-hidden">
        <div className="absolute inset-0 z-0 bg-gradient-to-br from-blue-50 via-white to-orange-50 dark:from-gray-900 dark:via-gray-800 dark:to-blue-900/20"></div>
        {/* Animated blobs */}
        <div className="absolute top-20 left-10 w-72 h-72 bg-[#fbbf24] rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob"></div>
        <div className="absolute top-40 right-10 w-72 h-72 bg-[#1e3a8a] rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-2000"></div>

        <div className="relative z-10 max-w-7xl mx-auto px-6 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 mb-6 rounded-full bg-blue-100 dark:bg-blue-900/40 text-[#1e3a8a] dark:text-blue-300 text-sm font-semibold font-mono shadow-sm">
            <span className="flex h-2 w-2 rounded-full bg-[#fbbf24]"></span>
            Next generation education platform
          </div>
          <h1 className="text-5xl md:text-7xl font-extrabold text-gray-900 dark:text-white tracking-tight mb-8 drop-shadow-sm">
            Manage Your School <br/>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#1e3a8a] to-blue-500">Smarter</span>.
          </h1>
          <p className="text-xl md:text-2xl text-gray-600 dark:text-gray-300 max-w-2xl mx-auto mb-10 leading-relaxed">
            The all-in-one Content Management System that gives educators, administrators, and students the tools they need to succeed.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/login" className="w-full sm:w-auto px-8 py-4 bg-[#1e3a8a] hover:bg-blue-800 text-white text-lg font-bold rounded-full shadow-2xl hover:shadow-blue-900/30 hover:-translate-y-1 transition-all">
              Get Started Free
            </Link>
            <a href="#features" className="w-full sm:w-auto px-8 py-4 bg-white dark:bg-gray-800 border-2 border-gray-200 dark:border-gray-700 text-gray-800 dark:text-gray-200 hover:border-[#1e3a8a] dark:hover:border-blue-500 text-lg font-bold rounded-full transition-all flex items-center justify-center gap-2 group">
              Learn More
              <svg className="w-5 h-5 group-hover:translate-y-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" /></svg>
            </a>
          </div>
        </div>
      </section>

      {/* 3. STATS BAR */}
      <section className="relative z-20 max-w-7xl mx-auto px-6 -mt-10 lg:-mt-16 mb-20">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard label="Students Managed" value={25000} icon="👨‍🎓" />
          <StatCard label="Teachers" value={1200} icon="👩‍🏫" />
          <StatCard label="Classes" value={8500} icon="📚" />
          <StatCard label="Schools Using" value={45} icon="🏫" />
        </div>
      </section>

      {/* 4. FEATURES SECTION */}
      <section id="features" className="py-24 bg-white dark:bg-gray-900">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-[#fbbf24] font-bold tracking-widest uppercase text-sm mb-2">Powerful Capabilities</h2>
            <h3 className="text-3xl md:text-5xl font-extrabold text-gray-900 dark:text-white mb-6">Everything you need to run your school</h3>
            <p className="text-lg text-gray-600 dark:text-gray-400">Streamline your daily administrative tasks with our perfectly crafted suite of features.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[
              { icon: '👩‍🎓', title: 'Student Management', desc: 'Maintain complete student profiles, grades, attendance, and parent contact info.' },
              { icon: '👨‍🏫', title: 'Teacher Management', desc: 'Organize teaching staff, track subjects, and assign schedules dynamically.' },
              { icon: '📅', title: 'Class Scheduling', desc: 'Build conflict-free timetables, manage room capacities, and track enrollments easily.' },
              { icon: '📢', title: 'Announcements', desc: 'Broadcast high-priority messages and daily updates to the entire school.' },
              { icon: '🔐', title: 'Role Based Access', desc: 'Robust security ensuring admins, teachers, and students see only what they need to.' },
              { icon: '📁', title: 'File Uploads', desc: 'Secure cloud storage for student photos, lesson plans, and assignments.' }
            ].map((feature, idx) => (
              <div key={idx} className="p-8 rounded-2xl bg-gray-50 dark:bg-gray-800 border-2 border-transparent hover:border-[#1e3a8a] dark:hover:border-blue-500 hover:shadow-xl hover:-translate-y-2 transition-all duration-300 group">
                <div className="text-4xl mb-6 p-4 bg-white dark:bg-gray-700 inline-block rounded-xl shadow-sm group-hover:scale-110 transition-transform">
                  {feature.icon}
                </div>
                <h4 className="text-2xl font-bold text-gray-900 dark:text-white mb-3">{feature.title}</h4>
                <p className="text-gray-600 dark:text-gray-400 leading-relaxed">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. HOW IT WORKS */}
      <section id="how-it-works" className="py-24 bg-gray-50 dark:bg-gray-800 border-y border-gray-100 dark:border-gray-700">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-[#fbbf24] font-bold tracking-widest uppercase text-sm mb-2">Simple Process</h2>
            <h3 className="text-3xl md:text-5xl font-extrabold text-gray-900 dark:text-white mb-6">How it Works</h3>
          </div>

          <div className="flex flex-col md:flex-row justify-between items-start relative gap-12 md:gap-4">
            {/* Desktop Connector Line */}
            <div className="hidden md:block absolute top-[60px] left-[15%] right-[15%] h-1 bg-gradient-to-r from-gray-200 via-[#1e3a8a] to-gray-200 dark:from-gray-700 dark:via-blue-500 dark:to-gray-700 z-0"></div>

            {[
              { step: 1, title: 'Create Account', desc: 'Sign up in seconds and get instant access to your dedicated workspace.' },
              { step: 2, title: 'Set Up Your School', desc: 'Import students, invite teachers, and configure your classroom schedules.' },
              { step: 3, title: 'Start Managing', desc: 'Enjoy a smooth, automated workflow for all your educational needs.' }
            ].map((item) => (
              <div key={item.step} className="flex-1 flex flex-col items-center text-center relative z-10 w-full">
                <div className="w-20 h-20 rounded-full bg-[#1e3a8a] text-white flex items-center justify-center text-3xl font-bold shadow-xl border-4 border-white dark:border-gray-800 mb-6 group hover:bg-[#fbbf24] hover:text-[#1e3a8a] transition-colors">
                  {item.step}
                </div>
                <h4 className="text-xl font-bold text-gray-900 dark:text-white mb-3">{item.title}</h4>
                <p className="text-gray-600 dark:text-gray-400 max-w-xs">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. TESTIMONIALS */}
      <section id="testimonials" className="py-24 bg-white dark:bg-gray-900">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <h3 className="text-3xl md:text-5xl font-extrabold text-gray-900 dark:text-white mb-6">Loved by Educators</h3>
            <p className="text-lg text-gray-600 dark:text-gray-400">See what our users are saying about SchoolCMS</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { name: 'Sarah Jenkins', role: 'School Principal', text: '“This CMS completely changed how we organize our semester. The dashboard is stunningly fast and ridiculously easy to use.”' },
              { name: 'Mark Roberts', role: 'Senior Administrator', text: '“We replaced 4 different tools with SchoolCMS. Tracking student progress and messaging teachers has never been this smooth.”' },
              { name: 'Emily Chen', role: 'Science Teacher', text: '“I actually enjoy logging in daily now! The class scheduling feature saves me hours of manual excel sheet formatting every week.”' }
            ].map((t, idx) => (
              <div key={idx} className="bg-gray-50 dark:bg-gray-800 p-8 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 relative mt-6">
                <div className="absolute -top-6 left-8 text-5xl opacity-20">❝</div>
                <div className="flex gap-1 mb-4 text-[#fbbf24]">
                  {[1, 2, 3, 4, 5].map(star => <svg key={star} className="w-5 h-5 fill-current" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" /></svg>)}
                </div>
                <p className="text-gray-700 dark:text-gray-300 italic mb-6 leading-relaxed relative z-10">{t.text}</p>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900 text-[#1e3a8a] dark:text-blue-300 flex items-center justify-center font-bold">{t.name[0]}</div>
                  <div>
                    <div className="font-bold text-gray-900 dark:text-white">{t.name}</div>
                    <div className="text-sm text-gray-500 dark:text-gray-400">{t.role}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. CTA BANNER */}
      <section className="py-20 bg-[#1e3a8a] relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white opacity-5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-[#fbbf24] opacity-10 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2"></div>
        
        <div className="max-w-4xl mx-auto px-6 text-center relative z-10">
          <h2 className="text-3xl md:text-5xl font-extrabold text-white mb-6">Ready to transform your school?</h2>
          <p className="text-xl text-blue-100 mb-10 max-w-2xl mx-auto">Join thousands of educators who are already using our platform to save time and focus on what matters most—teaching.</p>
          <Link href="/login" className="inline-block px-10 py-5 bg-[#fbbf24] hover:bg-yellow-300 text-[#1e3a8a] text-xl font-extrabold rounded-full shadow-xl hover:shadow-2xl hover:-translate-y-1 transition-all">
            Login to Dashboard
          </Link>
        </div>
      </section>

      {/* 8. FOOTER */}
      <footer className="bg-gray-900 border-t border-gray-800 text-gray-400 py-12">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8 pb-8 border-b border-gray-800">
            <div className="col-span-1 md:col-span-2">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 rounded-lg bg-[#fbbf24] text-[#1e3a8a] flex items-center justify-center font-bold text-xl">S</div>
                <span className="text-2xl font-bold text-white tracking-tight">SchoolCMS</span>
              </div>
              <p className="max-w-xs text-sm leading-relaxed mb-6">Modernizing education management with powerful, easy-to-use software built for the future.</p>
            </div>
            
            <div>
              <h4 className="text-white font-bold mb-4">Product</h4>
              <ul className="space-y-2 text-sm">
                <li><a href="#features" className="hover:text-[#fbbf24] transition-colors">Features</a></li>
                <li><a href="#how-it-works" className="hover:text-[#fbbf24] transition-colors">How it Works</a></li>
                <li><a href="#testimonials" className="hover:text-[#fbbf24] transition-colors">Testimonials</a></li>
              </ul>
            </div>
            
            <div>
              <h4 className="text-white font-bold mb-4">Company</h4>
              <ul className="space-y-2 text-sm">
                <li><a href="#" className="hover:text-[#fbbf24] transition-colors">About</a></li>
                <li><a href="#" className="hover:text-[#fbbf24] transition-colors">Contact</a></li>
                <li><a href="#" className="hover:text-[#fbbf24] transition-colors">Privacy Policy</a></li>
              </ul>
            </div>
          </div>
          <div className="text-center text-sm flex flex-col md:flex-row justify-between items-center text-gray-500">
            <p>&copy; {new Date().getFullYear()} SchoolCMS. All rights reserved.</p>
            <p className="mt-2 md:mt-0">Designed with Next.js & Tailwind</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
