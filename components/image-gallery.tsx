'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import { G3970_IMAGES } from '@/lib/rv-images';

// Flatten all images into a single array with labels
const getAllImages = () => {
  const images: { url: string; label: string; category: string }[] = [];
  
  Object.entries(G3970_IMAGES).forEach(([category, items]) => {
    Object.entries(items).forEach(([key, url]) => {
      // Convert camelCase to Title Case
      const label = key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
      images.push({ url, label, category });
    });
  });
  
  return images;
};

const IMAGES = getAllImages();

interface ImageGalleryProps {
  onClose?: () => void;
}

export function ImageGallery({ onClose }: ImageGalleryProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const [swipeOffset, setSwipeOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [expandedRect, setExpandedRect] = useState<DOMRect | null>(null);
  const gridRefs = useRef<(HTMLDivElement | null)[]>([]);
  const touchStart = useRef({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  const handleImageClick = useCallback((index: number) => {
    const rect = gridRefs.current[index]?.getBoundingClientRect();
    if (rect) {
      setExpandedRect(rect);
    }
    setSelectedIndex(index);
    // Small delay to allow rect capture before expanding
    requestAnimationFrame(() => {
      setIsExpanded(true);
    });
  }, []);

  const handleClose = useCallback(() => {
    setIsExpanded(false);
    // Wait for collapse animation before clearing selection
    setTimeout(() => {
      setSelectedIndex(null);
      setExpandedRect(null);
      setSwipeOffset(0);
    }, 400);
  }, []);

  const handlePrev = useCallback(() => {
    if (selectedIndex === null) return;
    const newIndex = selectedIndex > 0 ? selectedIndex - 1 : IMAGES.length - 1;
    setSelectedIndex(newIndex);
  }, [selectedIndex]);

  const handleNext = useCallback(() => {
    if (selectedIndex === null) return;
    const newIndex = selectedIndex < IMAGES.length - 1 ? selectedIndex + 1 : 0;
    setSelectedIndex(newIndex);
  }, [selectedIndex]);

  // Touch handlers for swipe navigation and dismiss
  const handleTouchStart = useCallback((e: React.TouchEvent | React.MouseEvent) => {
    if (!isExpanded) return;
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    touchStart.current = { x: clientX, y: clientY };
    setIsDragging(true);
  }, [isExpanded]);

  const handleTouchMove = useCallback((e: React.TouchEvent | React.MouseEvent) => {
    if (!isDragging || !isExpanded) return;
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    const deltaX = clientX - touchStart.current.x;
    const deltaY = clientY - touchStart.current.y;
    
    // If vertical swipe is dominant, use that for dismiss
    if (Math.abs(deltaY) > Math.abs(deltaX) && Math.abs(deltaY) > 20) {
      setSwipeOffset(deltaY);
    } else if (Math.abs(deltaX) > 20) {
      // Horizontal swipe for navigation
      setSwipeOffset(deltaX);
    }
  }, [isDragging, isExpanded]);

  const handleTouchEnd = useCallback(() => {
    if (!isDragging) return;
    setIsDragging(false);
    
    // Dismiss threshold (vertical)
    if (Math.abs(swipeOffset) > 150 && swipeOffset === Math.abs(swipeOffset) * Math.sign(swipeOffset)) {
      // Check if it was a vertical swipe
      const wasVertical = Math.abs(swipeOffset) > 100;
      if (wasVertical && swipeOffset > 100) {
        handleClose();
        return;
      }
    }
    
    // Navigation threshold (horizontal)
    if (swipeOffset < -80) {
      handleNext();
    } else if (swipeOffset > 80) {
      handlePrev();
    }
    
    setSwipeOffset(0);
  }, [isDragging, swipeOffset, handleClose, handleNext, handlePrev]);

  // Keyboard navigation
  useEffect(() => {
    if (!isExpanded) return;
    
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
      if (e.key === 'ArrowLeft') handlePrev();
      if (e.key === 'ArrowRight') handleNext();
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isExpanded, handleClose, handlePrev, handleNext]);

  const selectedImage = selectedIndex !== null ? IMAGES[selectedIndex] : null;

  return (
    <div className="flex flex-col h-full bg-background" ref={containerRef}>
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border">
        <h2 className="text-lg font-semibold">G3970 Gallery</h2>
        {onClose && (
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-secondary transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Grid */}
      <div className="flex-1 overflow-auto p-3">
        <div className="grid grid-cols-3 gap-2">
          {IMAGES.map((image, index) => (
            <div
              key={index}
              ref={el => { gridRefs.current[index] = el; }}
              onClick={() => handleImageClick(index)}
              className="aspect-square rounded-lg overflow-hidden cursor-pointer bg-secondary relative"
              style={{
                opacity: selectedIndex === index && isExpanded ? 0 : 1,
                transition: 'opacity 0.3s ease-out',
              }}
            >
              <img
                src={image.url}
                alt={image.label}
                className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                referrerPolicy="no-referrer"
                loading="lazy"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Expanded View Overlay */}
      {selectedIndex !== null && (
        <div
          className="fixed inset-0 z-50"
          style={{
            backgroundColor: isExpanded ? 'rgba(0, 0, 0, 0.95)' : 'transparent',
            transition: 'background-color 0.4s ease-out',
            pointerEvents: isExpanded ? 'auto' : 'none',
          }}
          onClick={handleClose}
        >
          {/* Navigation buttons */}
          {isExpanded && (
            <>
              <button
                onClick={(e) => { e.stopPropagation(); handlePrev(); }}
                className="absolute left-4 top-1/2 -translate-y-1/2 z-10 p-3 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
              >
                <ChevronLeft className="w-6 h-6 text-white" />
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); handleNext(); }}
                className="absolute right-4 top-1/2 -translate-y-1/2 z-10 p-3 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
              >
                <ChevronRight className="w-6 h-6 text-white" />
              </button>
            </>
          )}

          {/* Close button */}
          {isExpanded && (
            <button
              onClick={handleClose}
              className="absolute top-4 right-4 z-10 p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
            >
              <X className="w-6 h-6 text-white" />
            </button>
          )}

          {/* Image container with shared element animation */}
          <div
            onClick={(e) => e.stopPropagation()}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            onMouseDown={handleTouchStart}
            onMouseMove={handleTouchMove}
            onMouseUp={handleTouchEnd}
            onMouseLeave={handleTouchEnd}
            className="absolute touch-none"
            style={{
              ...(isExpanded ? {
                top: '50%',
                left: '50%',
                width: '90%',
                maxWidth: '600px',
                transform: `translate(-50%, -50%) translateY(${swipeOffset}px) scale(${1 - Math.abs(swipeOffset) / 1000})`,
                opacity: 1 - Math.abs(swipeOffset) / 400,
              } : expandedRect ? {
                top: expandedRect.top,
                left: expandedRect.left,
                width: expandedRect.width,
                height: expandedRect.height,
                transform: 'none',
                opacity: 1,
              } : {}),
              transition: isDragging ? 'none' : 'all 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          >
            {selectedImage && (
              <div className="rounded-xl overflow-hidden shadow-2xl">
                <img
                  src={selectedImage.url}
                  alt={selectedImage.label}
                  className="w-full h-auto object-contain"
                  referrerPolicy="no-referrer"
                  style={{
                    maxHeight: isExpanded ? '70vh' : 'none',
                  }}
                />
                {isExpanded && (
                  <div 
                    className="p-4 bg-black/80"
                    style={{
                      opacity: isExpanded ? 1 : 0,
                      transition: 'opacity 0.3s ease-out 0.2s',
                    }}
                  >
                    <p className="text-white font-medium">{selectedImage.label}</p>
                    <p className="text-white/60 text-sm capitalize">{selectedImage.category}</p>
                    <p className="text-white/40 text-xs mt-1">{selectedIndex + 1} of {IMAGES.length}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
