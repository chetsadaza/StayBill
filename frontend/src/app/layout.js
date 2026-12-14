'use client';

import { useState, useEffect, useCallback } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Sidebar from '@/components/layout/Sidebar';
import Header from '@/components/layout/Header';
import BottomNav from '@/components/layout/BottomNav';
import { api } from '@/lib/api';
import './globals.css';

export default function RootLayout({ children }) {
  const [dormitoryName, setDormitoryName] = useState('StayBill');
  const [dormitoryLogo, setDormitoryLogo] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [theme, setTheme] = useState('dark');
  const [user, setUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);

  const pathname = usePathname();
  const router = useRouter();

  const isSharePage = pathname && pathname.startsWith('/share');
  const isLoginPage = pathname && pathname === '/login';
  const isPublicPage = isSharePage || isLoginPage;

  // Load saved theme from localStorage on mount
  useEffect(() => {
    const savedTheme = localStorage.getItem('staybill-theme') || 'dark';
    setTheme(savedTheme);
    document.documentElement.setAttribute('data-theme', savedTheme);
  }, []);

  // Toggle between light and dark
  const toggleTheme = () => {
    const newTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('staybill-theme', newTheme);
  };

  // Authentication check (avoid re-fetching /auth/me on every route click once verified)
  useEffect(() => {
    const checkAuth = async () => {
      const token = localStorage.getItem('staybill-token');

      if (!token) {
        setUser(null);
        setAuthChecked(true);
        if (!isPublicPage) {
          router.replace('/login');
        }
        return;
      }

      // Already authenticated in state — skip redundant /auth/me call on navigation
      if (user) {
        setAuthChecked(true);
        return;
      }

      try {
        const res = await api.getMe();
        if (res.success && res.data) {
          setUser(res.data);
        } else {
          localStorage.removeItem('staybill-token');
          setUser(null);
          if (!isPublicPage) {
            router.replace('/login');
          }
        }
      } catch (err) {
        console.error('Auth check failed', err);
        localStorage.removeItem('staybill-token');
        setUser(null);
        if (!isPublicPage) {
          router.replace('/login');
        }
      } finally {
        setAuthChecked(true);
      }
    };

    checkAuth();
  }, [pathname, user, isPublicPage, router]);

  // Load public branding on mount (works on login, share, and dashboard pages)
  useEffect(() => {
    const fetchBranding = async () => {
      try {
        const res = await api.getPublicBranding();
        if (res.success && res.data) {
          if (res.data.dormitoryName) setDormitoryName(res.data.dormitoryName);
          setDormitoryLogo(res.data.dormitoryLogo || '');
        }
      } catch (err) {
        console.error('Failed to load public branding in root layout', err);
      }
    };
    fetchBranding();

    window.addEventListener('settingsUpdated', fetchBranding);
    return () => {
      window.removeEventListener('settingsUpdated', fetchBranding);
    };
  }, []);

  // Dynamically sync browser tab favicon with custom dormitory logo (or StayBill default icon)
  useEffect(() => {
    const iconHref = dormitoryLogo || '/icon.svg';
    const rels = ['icon', 'shortcut icon', 'apple-touch-icon'];
    rels.forEach((rel) => {
      let link = document.querySelector(`link[rel="${rel}"]`);
      if (!link) {
        link = document.createElement('link');
        link.rel = rel;
        document.head.appendChild(link);
      }
      link.href = iconHref;
    });
  }, [dormitoryLogo]);

  // Fetch dormitory name & logo after login as well
  useEffect(() => {
    if (!user) return; // Only fetch after login
    const fetchSettings = async () => {
      try {
        const res = await api.getSettings();
        if (res.success && res.data) {
          setDormitoryName(res.data.dormitoryName);
          setDormitoryLogo(res.data.dormitoryLogo || '');
        }
      } catch (err) {
        console.error('Failed to load dormitory settings in root layout', err);
      }
    };
    fetchSettings();
  }, [user]);

  // Logout handler
  const handleLogout = useCallback(() => {
    localStorage.removeItem('staybill-token');
    setUser(null);
    router.replace('/login');
  }, [router]);

  // Share page: standalone layout
  if (isSharePage) {
    return (
      <html lang="th" data-theme={theme}>
        <head>
          <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
          <title>StayBill — ใบแจ้งหนี้ค่าเช่า</title>
          <meta name="description" content="ดูรายละเอียดใบแจ้งหนี้ค่าเช่าหอพักของคุณ" />
          <link rel="icon" href={dormitoryLogo || '/icon.svg'} />
        </head>
        <body style={{ background: 'var(--bg-primary)', margin: 0, padding: 0 }}>
          <main style={{ minHeight: '100vh' }}>
            {children}
          </main>
        </body>
      </html>
    );
  }

  // Login page: standalone layout (no sidebar/header)
  if (isLoginPage) {
    return (
      <html lang="th" data-theme={theme}>
        <head>
          <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
          <title>StayBill — เข้าสู่ระบบ</title>
          <meta name="description" content="เข้าสู่ระบบจัดการหอพักอัจฉริยะ StayBill" />
          <link rel="icon" href={dormitoryLogo || '/icon.svg'} />
        </head>
        <body style={{ background: 'var(--bg-primary)', margin: 0, padding: 0 }}>
          {children}
        </body>
      </html>
    );
  }

  // Protected pages: show loading while checking auth
  if (!authChecked) {
    return (
      <html lang="th" data-theme={theme}>
        <head>
          <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
          <title>StayBill — ระบบจัดการหอพักอัจฉริยะ</title>
          <meta name="description" content="ระบบจัดการหอพักอัจฉริยะ จัดการผู้เช่า ห้องพัก คำนวณบิลรายเดือน และสถิติครบวงจร" />
          <link rel="icon" href={dormitoryLogo || '/icon.svg'} />
        </head>
        <body>
          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center', 
            minHeight: '100vh', 
            background: 'var(--bg-primary)',
            flexDirection: 'column',
            gap: '16px'
          }}>
            <div className="spinner"></div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>กำลังตรวจสอบสิทธิ์การเข้าใช้งาน...</p>
          </div>
        </body>
      </html>
    );
  }

  // If not authenticated after check, don't render dashboard (redirect will happen)
  if (!user) {
    return (
      <html lang="th" data-theme={theme}>
        <head>
          <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
          <title>StayBill — ระบบจัดการหอพักอัจฉริยะ</title>
          <link rel="icon" href={dormitoryLogo || '/icon.svg'} />
        </head>
        <body>
          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center', 
            minHeight: '100vh', 
            background: 'var(--bg-primary)',
            flexDirection: 'column',
            gap: '16px'
          }}>
            <div className="spinner"></div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>กำลังเปลี่ยนเส้นทาง...</p>
          </div>
        </body>
      </html>
    );
  }

  return (
    <html lang="th" data-theme={theme}>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <title>StayBill — ระบบจัดการหอพักอัจฉริยะ</title>
        <meta name="description" content="ระบบจัดการหอพักอัจฉริยะ จัดการผู้เช่า ห้องพัก คำนวณบิลรายเดือน และสถิติครบวงจร" />
        <link rel="icon" href={dormitoryLogo || '/icon.svg'} />
      </head>
      <body>
        <div className="app-container">
          <Sidebar dormitoryName={dormitoryName} dormitoryLogo={dormitoryLogo} isOpen={sidebarOpen} setIsOpen={setSidebarOpen} />
          
          {sidebarOpen && (
            <div 
              className="sidebar-backdrop" 
              onClick={() => setSidebarOpen(false)}
            />
          )}
          
          <div className="main-content-wrapper">
            <Header 
              dormitoryName={dormitoryName} 
              toggleSidebar={() => setSidebarOpen(!sidebarOpen)} 
              theme={theme}
              toggleTheme={toggleTheme}
              user={user}
              onLogout={handleLogout}
            />
            
            <main className="main-content">
              {children}
            </main>
          </div>

          {/* Bottom navigation bar visible on mobile */}
          <BottomNav />
        </div>
      </body>
    </html>
  );
}
