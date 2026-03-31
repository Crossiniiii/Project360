import React from 'react';
import { motion } from 'framer-motion';
import { RefreshCw, AlertCircle } from 'lucide-react';

// Loading variants
export type LoadingVariant = 'spinner' | 'dots' | 'pulse' | 'skeleton' | 'progress';
export type LoadingSize = 'sm' | 'md' | 'lg' | 'xl';

interface LoadingSpinnerProps {
  size?: LoadingSize;
  variant?: LoadingVariant;
  text?: string;
  className?: string;
  progress?: number; // For progress variant
}

const sizeClasses = {
  sm: 'w-4 h-4',
  md: 'w-6 h-6',
  lg: 'w-8 h-8',
  xl: 'w-12 h-12',
};

const textSizes = {
  sm: 'text-xs',
  md: 'text-sm',
  lg: 'text-base',
  xl: 'text-lg',
};

export function LoadingSpinner({ 
  size = 'md', 
  variant = 'spinner', 
  text, 
  className = '',
  progress = 0 
}: LoadingSpinnerProps) {
  const renderIcon = () => {
    switch (variant) {
      case 'dots':
        return (
          <div className="flex gap-1">
            {[0, 1, 2].map((i) => (
              <motion.div
                key={i}
                className={`${sizeClasses[size]} bg-brand-red rounded-full`}
                animate={{
                  scale: [1, 1.2, 1],
                  opacity: [0.5, 1, 0.5],
                }}
                transition={{
                  duration: 1.5,
                  repeat: Infinity,
                  delay: i * 0.2,
                }}
              />
            ))}
          </div>
        );

      case 'pulse':
        return (
          <motion.div
            className={`${sizeClasses[size]} bg-brand-red rounded-full`}
            animate={{
              scale: [1, 1.5, 1],
              opacity: [0.5, 0.8, 0.5],
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          />
        );

      case 'progress':
        return (
          <div className="w-full">
            <div className="flex items-center justify-between mb-2">
              <span className={`${textSizes[size]} text-surface-600`}>{text || 'Loading...'}</span>
              <span className={`${textSizes[size]} text-surface-600`}>{Math.round(progress)}%</span>
            </div>
            <div className="w-full bg-surface-200 rounded-full h-2">
              <motion.div
                className="bg-brand-red h-2 rounded-full"
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.3, ease: 'easeOut' }}
              />
            </div>
          </div>
        );

      case 'skeleton':
        return (
          <div className="animate-pulse space-y-2">
            <div className={`h-${size === 'sm' ? '4' : size === 'md' ? '6' : size === 'lg' ? '8' : '12'} bg-surface-200 rounded`} />
            {text && (
              <div className={`h-${size === 'sm' ? '3' : size === 'md' ? '4' : size === 'lg' ? '5' : '6'} bg-surface-200 rounded w-3/4`} />
            )}
          </div>
        );

      default: // spinner
        return (
          <motion.div
            className={`${sizeClasses[size]} border-2 border-brand-red border-t-transparent rounded-full`}
            animate={{ rotate: 360 }}
            transition={{
              duration: 1,
              repeat: Infinity,
              ease: 'linear',
            }}
          />
        );
    }
  };

  if (variant === 'progress') {
    return (
      <div className={`w-full ${className}`}>
        {renderIcon()}
      </div>
    );
  }

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      {renderIcon()}
      {text && (
        <span className={`${textSizes[size]} text-surface-600 font-medium`}>
          {text}
        </span>
      )}
    </div>
  );
}

// Full page loading
export function FullPageLoading({ text = 'Loading...' }: { text?: string }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface-50/80 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.9 }}
        className="flex flex-col items-center gap-4 bg-white rounded-2xl shadow-xl p-8"
      >
        <LoadingSpinner size="xl" text={text} />
      </motion.div>
    </div>
  );
}

// Card loading skeleton
export function CardSkeleton() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="bg-white rounded-xl shadow-sm p-6 space-y-4"
    >
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 bg-surface-200 rounded-full animate-pulse" />
        <div className="flex-1 space-y-2">
          <div className="h-4 bg-surface-200 rounded animate-pulse" />
          <div className="h-3 bg-surface-200 rounded w-3/4 animate-pulse" />
        </div>
      </div>
      <div className="space-y-2">
        <div className="h-3 bg-surface-200 rounded animate-pulse" />
        <div className="h-3 bg-surface-200 rounded w-5/6 animate-pulse" />
      </div>
    </motion.div>
  );
}

// Table loading skeleton
export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="bg-white rounded-xl shadow-sm overflow-hidden">
      <div className="border-b border-surface-200 p-4">
        <div className="h-6 bg-surface-200 rounded w-1/4 animate-pulse" />
      </div>
      <div className="divide-y divide-surface-200">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="p-4 space-y-2">
            <div className="flex items-center gap-4">
              <div className="h-4 bg-surface-200 rounded w-1/4 animate-pulse" />
              <div className="h-4 bg-surface-200 rounded w-1/3 animate-pulse" />
              <div className="h-4 bg-surface-200 rounded w-1/6 animate-pulse" />
            </div>
            <div className="h-3 bg-surface-200 rounded w-1/2 animate-pulse" />
          </div>
        ))}
      </div>
    </div>
  );
}

// Error state component
interface ErrorStateProps {
  error?: Error | string;
  onRetry?: () => void;
  onDismiss?: () => void;
  variant?: 'full' | 'inline' | 'card';
}

export function ErrorState({ 
  error, 
  onRetry, 
  onDismiss, 
  variant = 'full' 
}: ErrorStateProps) {
  const errorMessage = typeof error === 'string' ? error : error?.message || 'Something went wrong';
  
  const content = (
    <div className={`text-center ${
      variant === 'full' ? 'py-12' : variant === 'card' ? 'p-6' : 'py-4'
    }`}>
      <div className="flex items-center justify-center mb-4">
        <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
          <AlertCircle className="w-6 h-6 text-red-600" />
        </div>
      </div>
      
      <h3 className={`font-semibold text-surface-900 mb-2 ${
        variant === 'full' ? 'text-lg' : variant === 'card' ? 'text-base' : 'text-sm'
      }`}>
        Error
      </h3>
      
      <p className={`text-surface-600 mb-6 ${
        variant === 'full' ? 'text-sm' : 'text-xs'
      }`}>
        {errorMessage}
      </p>
      
      <div className="flex items-center justify-center gap-3">
        {onRetry && (
          <button
            onClick={onRetry}
            className="flex items-center gap-2 px-4 py-2 bg-brand-red text-white rounded-lg hover:bg-red-600 transition-colors text-sm font-medium"
          >
            <RefreshCw size={14} />
            Try Again
          </button>
        )}
        
        {onDismiss && (
          <button
            onClick={onDismiss}
            className="px-4 py-2 bg-surface-200 text-surface-700 rounded-lg hover:bg-surface-300 transition-colors text-sm font-medium"
          >
            Dismiss
          </button>
        )}
      </div>
    </div>
  );

  if (variant === 'full') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface-50">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-xl">
          {content}
        </div>
      </div>
    );
  }

  if (variant === 'card') {
    return <div className="bg-white rounded-xl shadow-sm">{content}</div>;
  }

  return content;
}

// Empty state component
interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  action?: {
    label: string;
    onClick: () => void;
  };
}

export function EmptyState({ title, description, icon, action }: EmptyStateProps) {
  return (
    <div className="text-center py-12">
      {icon && (
        <div className="flex items-center justify-center mb-4">
          {icon}
        </div>
      )}
      
      <h3 className="text-lg font-semibold text-surface-900 mb-2">
        {title}
      </h3>
      
      {description && (
        <p className="text-sm text-surface-600 mb-6 max-w-md mx-auto">
          {description}
        </p>
      )}
      
      {action && (
        <button
          onClick={action.onClick}
          className="px-6 py-3 bg-brand-red text-white rounded-xl hover:bg-red-600 transition-colors font-medium"
        >
          {action.label}
        </button>
      )}
    </div>
  );
}
