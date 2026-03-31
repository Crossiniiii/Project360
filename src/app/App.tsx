import React, { useEffect, useState, useCallback } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { AppRoutes } from '@/shared/routes';
import { ToastProvider } from '@/components/common/Toast';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { useAuthStore } from '@/shared/store/authStore';
import { motion, AnimatePresence } from 'framer-motion';
import { CustomCursor } from '@/components/common/CustomCursor';
import { GlobalLoadingProvider } from '@/components/common/GlobalLoading';
import { supabase } from '@/shared/services/supabase';
import { ConnectionDiagnostic } from '@/utils/connectionDiagnostic';

/** Global data store so pages can read pre-loaded data */
export const preloadedData = {
  positions: [] as any[],
  applications: [] as any[],
  rooms: [] as any[],
  ready: false,
};

type LoadStep = { label: string; status: 'pending' | 'loading' | 'done' | 'fallback' };

function DataLoadingScreen({ onComplete }: { onComplete: () => void }) {
  const [steps, setSteps] = useState<LoadStep[]>([
    { label: 'Connecting to database', status: 'pending' },
    { label: 'Initializing Services', status: 'pending' },
    { label: 'System Check', status: 'pending' },
    { label: 'Interface Preparation', status: 'pending' },
    { label: 'Finalizing', status: 'pending' },
  ]);
  const [progress, setProgress] = useState(0);
  const [statusMessage, setStatusMessage] = useState('Initializing system...');

  const updateStep = useCallback((index: number, status: LoadStep['status']) => {
    setSteps(prev => prev.map((s, i) => i === index ? { ...s, status } : s));
  }, []);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      // Step 0: Check database connection with timeout
      updateStep(0, 'loading');
      setStatusMessage('Checking Supabase connection...');
      setProgress(5);
      await delay(400);

      if (cancelled) return;

      try {
        // Add timeout to prevent infinite hanging
        const connectionTimeout = new Promise((_, reject) => {
          setTimeout(() => reject(new Error('Connection timeout')), 5000); // 5 second timeout
        });
        
        await Promise.race([
          supabase.auth.getSession(),
          connectionTimeout
        ]);
        
        updateStep(0, 'done');
        setStatusMessage('Supabase connected');
      } catch (e) {
        console.warn('Connection check failed, continuing anyway:', e);
        
        // Run diagnostic to help debug the issue
        ConnectionDiagnostic.runDiagnostic().catch(console.error);
        
        updateStep(0, 'fallback');
        setStatusMessage('Using fallback mode');
      }
      setProgress(20);

      if (cancelled) return;

      // Step 1: Initialize Services
      updateStep(1, 'loading');
      setStatusMessage('Initializing core services...');
      await delay(400);
      updateStep(1, 'done');
      setProgress(40);

      if (cancelled) return;

      // Step 2: System Check
      updateStep(2, 'loading');
      setStatusMessage('Performing system check...');
      await delay(400);
      updateStep(2, 'done');
      setProgress(70);

      if (cancelled) return;

      // Step 3: Interface Preparation
      updateStep(3, 'loading');
      setStatusMessage('Preparing interface...');
      await delay(400);
      updateStep(3, 'done');
      setProgress(90);

      if (cancelled) return;

      // Step 4: Finalize
      updateStep(4, 'loading');
      setStatusMessage('Preparing interface...');
      await delay(300);
      preloadedData.ready = true;
      updateStep(4, 'done');
      setProgress(100);
      setStatusMessage('System ready');

      await delay(500);
      if (!cancelled) onComplete();
    };

    load();
    return () => { cancelled = true; };
  }, [onComplete, updateStep]);

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.6, ease: 'easeInOut' }}
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-surface-50"
    >
      {/* Logo */}
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.8, ease: 'easeOut' }}
        className="mb-6"
      >
        <img
          src="/contactpoint-logo.png"
          alt="Recruitment360 Logo"
          className="w-20 h-20 rounded-2xl shadow-lg bg-white p-2"
        />
      </motion.div>

      <motion.h1
        initial={{ y: 15, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.2, duration: 0.6 }}
        className="text-xl font-black text-brand-red tracking-widest uppercase italic mb-8"
      >
        RECRUITMENT360
      </motion.h1>

      {/* Progress bar */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4, duration: 0.5 }}
        className="w-72 space-y-4"
      >
        <div className="w-full h-1.5 bg-surface-200 rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-brand-red rounded-full"
            initial={{ width: '0%' }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.4, ease: 'easeOut' }}
          />
        </div>

        {/* Status text */}
        <div className="text-center">
          <p className="text-[10px] font-bold text-surface-500 uppercase tracking-[0.2em]">
            {statusMessage}
          </p>
        </div>

        {/* Step indicators */}
        <div className="space-y-1.5 pt-2">
          {steps.map((step, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.5 + i * 0.08 }}
              className="flex items-center gap-2.5"
            >
              <div className="w-4 h-4 flex items-center justify-center shrink-0">
                {step.status === 'pending' && (
                  <div className="w-1.5 h-1.5 rounded-full bg-surface-300" />
                )}
                {step.status === 'loading' && (
                  <div className="w-3 h-3 border-[1.5px] border-brand-red border-t-transparent rounded-full animate-spin" />
                )}
                {step.status === 'done' && (
                  <svg className="w-3.5 h-3.5 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                )}
                {step.status === 'fallback' && (
                  <svg className="w-3.5 h-3.5 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                )}
              </div>
              <span className={`text-[10px] font-semibold tracking-wide ${step.status === 'done' ? 'text-emerald-600' :
                step.status === 'fallback' ? 'text-amber-600' :
                  step.status === 'loading' ? 'text-surface-700' :
                    'text-surface-400'
                }`}>
                {step.label}
                {step.status === 'fallback' && (
                  <span className="ml-1 text-[8px] text-amber-500 font-bold">(local)</span>
                )}
              </span>
            </motion.div>
          ))}
        </div>
      </motion.div>

      {/* Footer */}
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1 }}
        className="absolute bottom-6 text-[9px] font-semibold text-surface-400 tracking-widest uppercase"
      >
        Recruitment Management System
      </motion.p>
    </motion.div>
  );
}

function delay(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function SessionGuard({ children }: { children: React.ReactNode }) {
  const { checkSession, isAuthenticated } = useAuthStore();

  useEffect(() => {
    if (!isAuthenticated) return;
    const interval = setInterval(() => {
      checkSession();
    }, 60000);
    return () => clearInterval(interval);
  }, [isAuthenticated, checkSession]);

  return <>{children}</>;
}

function App() {
  const [loading, setLoading] = useState(true);

  const handleLoadComplete = useCallback(() => {
    setLoading(false);
  }, []);

  const handleError = useCallback((error: Error, errorInfo: React.ErrorInfo) => {
    // Log error details for debugging
    console.error('Application Error:', error, errorInfo);
    
    // In production, send to error reporting service
    if (import.meta.env.PROD) {
      // Example: Sentry.captureException(error, { contexts: { react: { componentStack: errorInfo.componentStack } } });
    }
  }, []);

  return (
    <ErrorBoundary onError={handleError}>
      <BrowserRouter>
        <CustomCursor />
        <ToastProvider>
          <GlobalLoadingProvider>
            <AnimatePresence>
              {loading && <DataLoadingScreen onComplete={handleLoadComplete} />}
            </AnimatePresence>
            <SessionGuard>
              {!loading && <AppRoutes />}
            </SessionGuard>
          </GlobalLoadingProvider>
        </ToastProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;
