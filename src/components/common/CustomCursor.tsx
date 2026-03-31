import { useEffect, useState } from 'react';
import { motion, useMotionValue } from 'framer-motion';

/**
 * CustomCursor - A simplified, static black arrow cursor.
 * Uses direct mouse positioning for zero-latency tracking.
 */
export const CustomCursor = () => {
    const [isVisible, setIsVisible] = useState(false);

    // Motion values to track actual mouse coordinates (unfiltered for speed)
    const cursorX = useMotionValue(-100);
    const cursorY = useMotionValue(-100);

    useEffect(() => {
        const isTouchDevice = !window.matchMedia('(pointer: fine)').matches;
        if (isTouchDevice) return;

        const moveCursor = (e: MouseEvent) => {
            cursorX.set(e.clientX);
            cursorY.set(e.clientY);
            if (!isVisible) setIsVisible(true);
        };

        const handleMouseLeave = () => setIsVisible(false);
        const handleMouseEnter = () => setIsVisible(true);

        window.addEventListener('mousemove', moveCursor);
        document.addEventListener('mouseleave', handleMouseLeave);
        document.addEventListener('mouseenter', handleMouseEnter);

        // Set initial visibility
        setIsVisible(true);

        return () => {
            window.removeEventListener('mousemove', moveCursor);
            document.removeEventListener('mouseleave', handleMouseLeave);
            document.removeEventListener('mouseenter', handleMouseEnter);
        };
    }, []);

    if (!isVisible) return null;

    return (
        <div className="fixed inset-0 pointer-events-none z-[999999]">
            <motion.div
                style={{
                    x: cursorX,
                    y: cursorY,
                }}
                className="relative"
            >
                <svg
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="black"
                    xmlns="http://www.w3.org/2000/svg"
                    style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                    }}
                >
                    <path
                        d="M0 0L9 20L12 13L20 10L0 0Z"
                        stroke="white"
                        strokeWidth="1.5"
                        strokeLinejoin="round"
                    />
                </svg>
            </motion.div>
        </div>
    );
};
