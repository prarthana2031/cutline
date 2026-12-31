import React, { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';

export const ThemeToggle: React.FC = () => {
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof document === 'undefined') return false;
    return document.documentElement.classList.contains('dark');
  });

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const syncWithSystem = (e: MediaQueryListEvent) => {
      try {
        if (!localStorage.getItem('color-scheme')) {
          document.documentElement.classList.toggle('dark', e.matches);
          setIsDark(e.matches);
        }
      } catch (_) {}
    };
    mq.addEventListener('change', syncWithSystem);
    return () => mq.removeEventListener('change', syncWithSystem);
  }, []);

  const toggle = () => {
    const nextDark = !isDark;
    const systemIsDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const meta = document.querySelector('meta[name="color-scheme"]') as HTMLMetaElement | null;

    try {
      if (nextDark === systemIsDark) {
        localStorage.removeItem('color-scheme');
        if (meta) meta.content = 'light dark';
      } else {
        const nextVal = nextDark ? 'dark' : 'light';
        localStorage.setItem('color-scheme', nextVal);
        if (meta) meta.content = nextVal;
      }
    } catch (_) {}

    document.documentElement.classList.toggle('dark', nextDark);
    setIsDark(nextDark);
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      className="inline-flex items-center gap-1.5 rounded-full border border-[#16323F]/15 dark:border-white/15 bg-white/80 dark:bg-canvas-darkCard px-3 py-1.5 text-xs font-semibold text-[#16323F] dark:text-slate-200 hover:border-[#16323F]/35 dark:hover:border-white/30 transition-colors"
    >
      {isDark ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-[#16323F]" />}
      <span>{isDark ? 'Light' : 'Dark'}</span>
    </button>
  );
};
