'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useCallback } from 'react';

// Detect if running in standalone PWA mode
export function useIsPWA() {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(display-mode: standalone)').matches || 
         (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
}

// Native back navigation that works in PWA standalone mode
export function useNativeBack(fallbackPath: string = '/') {
  const router = useRouter();
  
  const goBack = useCallback(() => {
    // Check if there's history to go back to
    if (typeof window !== 'undefined' && window.history.length > 1) {
      // Try native history back
      window.history.back();
    } else {
      // Fallback to explicit navigation
      router.push(fallbackPath);
    }
  }, [router, fallbackPath]);
  
  return goBack;
}

// Swipe edge gesture for back navigation
export function useSwipeBack(onBack: () => void, enabled: boolean = true) {
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);
  
  useEffect(() => {
    if (!enabled) return;
    
    const handleTouchStart = (e: TouchEvent) => {
      const touch = e.touches[0];
      // Only activate from left edge (within 20px)
      if (touch.clientX <= 20) {
        touchStartX.current = touch.clientX;
        touchStartY.current = touch.clientY;
      }
    };
    
    const handleTouchEnd = (e: TouchEvent) => {
      if (touchStartX.current === null || touchStartY.current === null) return;
      
      const touch = e.changedTouches[0];
      const deltaX = touch.clientX - touchStartX.current;
      const deltaY = Math.abs(touch.clientY - touchStartY.current);
      
      // Swipe right from edge: >80px horizontal, <50px vertical
      if (deltaX > 80 && deltaY < 50) {
        onBack();
      }
      
      touchStartX.current = null;
      touchStartY.current = null;
    };
    
    document.addEventListener('touchstart', handleTouchStart, { passive: true });
    document.addEventListener('touchend', handleTouchEnd, { passive: true });
    
    return () => {
      document.removeEventListener('touchstart', handleTouchStart);
      document.removeEventListener('touchend', handleTouchEnd);
    };
  }, [onBack, enabled]);
}

// Horizontal swipe gesture for prev/next
export function useSwipeNavigation(
  onSwipeLeft: () => void,
  onSwipeRight: () => void,
  enabled: boolean = true
) {
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  
  useEffect(() => {
    if (!enabled) return;
    
    const container = containerRef.current;
    if (!container) return;
    
    const handleTouchStart = (e: TouchEvent) => {
      const touch = e.touches[0];
      touchStartX.current = touch.clientX;
      touchStartY.current = touch.clientY;
    };
    
    const handleTouchEnd = (e: TouchEvent) => {
      if (touchStartX.current === null || touchStartY.current === null) return;
      
      const touch = e.changedTouches[0];
      const deltaX = touch.clientX - touchStartX.current;
      const deltaY = Math.abs(touch.clientY - touchStartY.current);
      
      // Only trigger if horizontal swipe is dominant (>100px X, <50px Y)
      if (Math.abs(deltaX) > 100 && deltaY < 50) {
        if (deltaX > 0) {
          onSwipeRight(); // Swipe right = previous
        } else {
          onSwipeLeft(); // Swipe left = next
        }
      }
      
      touchStartX.current = null;
      touchStartY.current = null;
    };
    
    container.addEventListener('touchstart', handleTouchStart, { passive: true });
    container.addEventListener('touchend', handleTouchEnd, { passive: true });
    
    return () => {
      container.removeEventListener('touchstart', handleTouchStart);
      container.removeEventListener('touchend', handleTouchEnd);
    };
  }, [onSwipeLeft, onSwipeRight, enabled]);
  
  return containerRef;
}
