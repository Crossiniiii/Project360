import React from 'react';
import { useEffect, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

// Transition types
export type TransitionType = 'fade' | 'slide' | 'scale' | 'flip' | 'none';

interface TransitionConfig {
  type: TransitionType;
  duration: number;
  ease: string | number[];
  delay?: number;
}

const defaultConfigs: Record<TransitionType, TransitionConfig> = {
  fade: { type: 'fade', duration: 0.3, ease: 'easeInOut' },
  slide: { type: 'slide', duration: 0.4, ease: 'easeInOut' },
  scale: { type: 'scale', duration: 0.3, ease: 'easeOut' },
  flip: { type: 'flip', duration: 0.6, ease: 'easeInOut' },
  none: { type: 'none', duration: 0, ease: 'linear' },
};

// Hook for managing smooth transitions
export function useSmoothTransition(
  isVisible: boolean,
  config: Partial<TransitionConfig> = {}
) {
  const [shouldRender, setShouldRender] = useState(isVisible);
  const finalConfig = { ...defaultConfigs.fade, ...config };

  useEffect(() => {
    if (isVisible) {
      setShouldRender(true);
    } else {
      const timer = setTimeout(() => {
        setShouldRender(false);
      }, finalConfig.duration * 1000);
      return () => clearTimeout(timer);
    }
  }, [isVisible, finalConfig.duration]);

  const getVariants = useCallback(() => {
    switch (finalConfig.type) {
      case 'slide':
        return {
          initial: { opacity: 0, x: -20 },
          animate: { opacity: 1, x: 0 },
          exit: { opacity: 0, x: 20 },
        };

      case 'scale':
        return {
          initial: { opacity: 0, scale: 0.9 },
          animate: { opacity: 1, scale: 1 },
          exit: { opacity: 0, scale: 0.9 },
        };

      case 'flip':
        return {
          initial: { opacity: 0, rotateY: 90 },
          animate: { opacity: 1, rotateY: 0 },
          exit: { opacity: 0, rotateY: -90 },
        };

      case 'fade':
      default:
        return {
          initial: { opacity: 0 },
          animate: { opacity: 1 },
          exit: { opacity: 0 },
        };

      case 'none':
        return {
          initial: {},
          animate: {},
          exit: {},
        };
    }
  }, [finalConfig.type]);

  const transition = {
    duration: finalConfig.duration,
    ease: finalConfig.ease,
    delay: finalConfig.delay || 0,
  };

  return {
    shouldRender,
    variants: getVariants(),
    transition,
  };
}

// Hook for staggered animations
export function useStaggeredAnimation(
  _itemCount: number,
  _staggerDelay: number = 0.1,
  _config: Partial<TransitionConfig> = {}
) {
  const getStaggerVariants = useCallback((_index: number) => ({
    initial: { opacity: 0, y: 20 },
    animate: { 
      opacity: 1, 
      y: 0,
    },
    exit: { 
      opacity: 0, 
      y: -20,
    },
  }), []);

  return { getStaggerVariants };
}

// Hook for page transitions
export function usePageTransition() {
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [transitionDirection, setTransitionDirection] = useState<'forward' | 'backward'>('forward');

  const startTransition = useCallback((direction: 'forward' | 'backward' = 'forward') => {
    setIsTransitioning(true);
    setTransitionDirection(direction);
    
    // Auto-complete transition after animation
    setTimeout(() => {
      setIsTransitioning(false);
    }, 400);
  }, []);

  const getVariants = useCallback(() => ({
    initial: { 
      opacity: 0, 
      scale: 0.98,
      filter: "blur(4px)",
      x: transitionDirection === 'forward' ? -20 : 20,
    },
    animate: { 
      opacity: 1, 
      scale: 1,
      filter: "blur(0px)",
      x: 0,
    },
    exit: { 
      opacity: 0, 
      scale: 1.02,
      filter: "blur(4px)",
      x: transitionDirection === 'forward' ? 20 : -20,
    },
  }), [transitionDirection]);

  const transition = {
    type: "spring" as const,
    stiffness: 260,
    damping: 20,
    mass: 0.5,
    opacity: { duration: 0.2 },
  };

  return {
    isTransitioning,
    startTransition,
    variants: getVariants(),
    transition,
  };
}

// Hook for data loading with smooth transitions
export function useDataTransition<T>(
  fetcher: () => Promise<T>,
  deps: React.DependencyList = []
) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [isInitial, setIsInitial] = useState(true);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    
    try {
      const result = await fetcher();
      setData(result);
      setIsInitial(false);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Unknown error'));
    } finally {
      setLoading(false);
    }
  }, [fetcher]);

  useEffect(() => {
    fetchData();
  }, deps);

  const retry = useCallback(() => {
    fetchData();
  }, [fetchData]);

  return {
    data,
    loading,
    error,
    isInitial,
    retry,
  };
}

// Animated list component
interface AnimatedListProps<T> {
  items: T[];
  renderItem: (item: T, index: number) => React.ReactNode;
  keyExtractor: (item: T, index: number) => string;
  staggerDelay?: number;
  className?: string;
  transition?: Partial<TransitionConfig>;
}

export function AnimatedList<T>({
  items,
  renderItem,
  keyExtractor,
  staggerDelay = 0.05,
  className = '',
  transition = {},
}: AnimatedListProps<T>) {
  const { getStaggerVariants } = useStaggeredAnimation(items.length, staggerDelay, transition);

  return React.createElement(
    "div",
    { className },
    React.createElement(
      AnimatePresence,
      { mode: "popLayout" },
      items.map((item, index) =>
        React.createElement(
          motion.div,
          {
            key: keyExtractor(item, index),
            ...getStaggerVariants(index),
            layout: true,
          },
          renderItem(item, index)
        )
      )
    )
  );
}

// Smooth fade component
interface SmoothFadeProps {
  children: React.ReactNode;
  show: boolean;
  duration?: number;
  delay?: number;
  className?: string;
}

export function SmoothFade({ 
  children, 
  show, 
  duration = 0.3, 
  delay = 0,
  className = '' 
}: SmoothFadeProps) {
  const { shouldRender, variants } = useSmoothTransition(show, {
    type: 'fade',
    duration,
    delay,
  });

  if (!shouldRender) return null;

  return React.createElement(
    motion.div,
    {
      className,
      variants,
      initial: "initial",
      animate: "animate",
      exit: "exit",
      transition: { duration, ease: [0.4, 0, 0.2, 1] },
    },
    children
  );
}

// Smooth slide component
interface SmoothSlideProps {
  children: React.ReactNode;
  show: boolean;
  direction?: 'up' | 'down' | 'left' | 'right';
  duration?: number;
  className?: string;
}

export function SmoothSlide({ 
  children, 
  show, 
  direction = 'up',
  duration = 0.4,
  className = '' 
}: SmoothSlideProps) {
  const getSlideVariants = () => {
    const axis = direction === 'left' || direction === 'right' ? 'x' : 'y';
    const value = direction === 'up' || direction === 'left' ? 20 : -20;
    
    return {
      initial: { opacity: 0, [axis]: value },
      animate: { opacity: 1, [axis]: 0 },
      exit: { opacity: 0, [axis]: -value },
    };
  };

  const { shouldRender } = useSmoothTransition(show, { type: 'slide', duration });

  if (!shouldRender) return null;

  return React.createElement(
    motion.div,
    {
      className,
      variants: getSlideVariants(),
      initial: "initial",
      animate: "animate",
      exit: "exit",
      transition: { duration, ease: [0.4, 0, 0.2, 1] },
    },
    children
  );
}
