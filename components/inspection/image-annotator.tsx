'use client';

import { useState, useRef, useEffect } from 'react';
import { useInspectionStore } from '@/lib/inspection-store';
import { X, Check, Undo, Trash2 } from 'lucide-react';
import { useSwipeBack } from '@/hooks/use-native-navigation';

interface ImageAnnotatorProps {
  itemId: string;
  stepIndex: number;
  mediaId: string;
  imageUrl: string;
  onClose: () => void;
}

interface Point {
  x: number;
  y: number;
}

interface Stroke {
  points: Point[];
  color: string;
  width: number;
}

export function ImageAnnotator({ itemId, stepIndex, mediaId, imageUrl, onClose }: ImageAnnotatorProps) {
  const { updateMediaAnnotation, stepMedia, getStepKey } = useInspectionStore();
  const stepKey = getStepKey(itemId, stepIndex);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  
  // Swipe to close
  useSwipeBack(onClose);
  
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [currentStroke, setCurrentStroke] = useState<Point[]>([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [color, setColor] = useState('#ef4444'); // Red default
  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });
  const [isLoaded, setIsLoaded] = useState(false);
  
  const colors = [
    '#ef4444', // Red
    '#f59e0b', // Amber
    '#22c55e', // Green
    '#ffffff', // White
    '#000000', // Black
  ];
  
  // Load existing annotations
  useEffect(() => {
    const mediaItems = stepMedia[stepKey] || [];
    const mediaItem = mediaItems.find(m => m.id === mediaId);
    if (mediaItem?.annotations) {
      try {
        const saved = JSON.parse(mediaItem.annotations);
        setStrokes(saved);
      } catch {
        // Invalid JSON, start fresh
      }
    }
  }, [stepKey, mediaId, stepMedia]);
  
  // Load image and set canvas size
  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      imageRef.current = img;
      
      if (containerRef.current) {
        const containerWidth = containerRef.current.clientWidth;
        const containerHeight = containerRef.current.clientHeight;
        
        // Fit image within container while maintaining aspect ratio
        const scale = Math.min(
          containerWidth / img.width,
          containerHeight / img.height
        );
        
        setCanvasSize({
          width: img.width * scale,
          height: img.height * scale,
        });
        setIsLoaded(true);
      }
    };
    img.onerror = () => {
      console.error('[v0] Failed to load image for annotation');
    };
    img.src = imageUrl;
  }, [imageUrl]);
  
  // Redraw canvas when strokes change
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || !imageRef.current || !isLoaded) return;
    
    // Clear and draw image
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(imageRef.current, 0, 0, canvas.width, canvas.height);
    
    // Draw all strokes
    [...strokes, { points: currentStroke, color, width: 4 }].forEach((stroke) => {
      if (stroke.points.length < 2) return;
      
      ctx.beginPath();
      ctx.strokeStyle = stroke.color;
      ctx.lineWidth = stroke.width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      
      ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
      stroke.points.forEach((point) => {
        ctx.lineTo(point.x, point.y);
      });
      ctx.stroke();
    });
  }, [strokes, currentStroke, color, canvasSize, isLoaded]);
  
  const getCanvasPoint = (e: React.TouchEvent | React.MouseEvent): Point => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    
    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0]?.clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0]?.clientY : e.clientY;
    
    if (clientX === undefined || clientY === undefined) {
      return { x: 0, y: 0 };
    }
    
    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
  };
  
  const handleStart = (e: React.TouchEvent | React.MouseEvent) => {
    e.preventDefault();
    setIsDrawing(true);
    const point = getCanvasPoint(e);
    setCurrentStroke([point]);
  };
  
  const handleMove = (e: React.TouchEvent | React.MouseEvent) => {
    if (!isDrawing) return;
    e.preventDefault();
    const point = getCanvasPoint(e);
    setCurrentStroke(prev => [...prev, point]);
  };
  
  const handleEnd = () => {
    if (currentStroke.length > 1) {
      setStrokes(prev => [...prev, { points: currentStroke, color, width: 4 }]);
    }
    setCurrentStroke([]);
    setIsDrawing(false);
  };
  
  const handleUndo = () => {
    setStrokes(prev => prev.slice(0, -1));
  };
  
  const handleClear = () => {
    setStrokes([]);
  };
  
  const handleSave = () => {
    // Save annotations as JSON
    updateMediaAnnotation(stepKey, mediaId, JSON.stringify(strokes));
    onClose();
  };
  
  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-2 py-2 pt-safe">
        <button 
          onClick={onClose}
          className="h-11 w-11 flex items-center justify-center rounded-lg text-white active:bg-white/20"
          aria-label="Close"
        >
          <X className="w-6 h-6" />
        </button>
        
        <span className="text-white font-medium">Annotate</span>
        
        <button 
          onClick={handleSave}
          className="h-11 w-11 flex items-center justify-center rounded-lg text-white active:bg-white/20"
          aria-label="Save"
        >
          <Check className="w-6 h-6" />
        </button>
      </div>
      
      {/* Canvas */}
      <div 
        ref={containerRef} 
        className="flex-1 flex items-center justify-center overflow-hidden px-4"
      >
        {canvasSize.width > 0 && (
          <canvas
            ref={canvasRef}
            width={canvasSize.width}
            height={canvasSize.height}
            onTouchStart={handleStart}
            onTouchMove={handleMove}
            onTouchEnd={handleEnd}
            onMouseDown={handleStart}
            onMouseMove={handleMove}
            onMouseUp={handleEnd}
            onMouseLeave={handleEnd}
            className="touch-none"
            style={{ 
              maxWidth: '100%',
              maxHeight: '100%',
            }}
          />
        )}
      </div>
      
      {/* Controls */}
      <div className="p-4 pb-safe">
        {/* Color Picker - 44px minimum touch targets */}
        <div className="flex items-center justify-center gap-3 mb-4">
          {colors.map((c) => (
            <button
              key={c}
              onClick={() => setColor(c)}
              className={`w-11 h-11 rounded-full border-2 transition-transform ${
                color === c ? 'scale-110 border-white' : 'border-transparent'
              }`}
              style={{ backgroundColor: c }}
              aria-label={`Select ${c} color`}
            />
          ))}
        </div>
        
        {/* Actions */}
        <div className="flex gap-3">
          <button
            onClick={handleUndo}
            disabled={strokes.length === 0}
            className={`flex-1 h-12 rounded-lg border border-white/30 flex items-center justify-center gap-2 text-white active:bg-white/10 ${
              strokes.length === 0 ? 'opacity-30' : ''
            }`}
          >
            <Undo className="w-5 h-5" />
            Undo
          </button>
          <button
            onClick={handleClear}
            disabled={strokes.length === 0}
            className={`flex-1 h-12 rounded-lg border border-white/30 flex items-center justify-center gap-2 text-white active:bg-white/10 ${
              strokes.length === 0 ? 'opacity-30' : ''
            }`}
          >
            <Trash2 className="w-5 h-5" />
            Clear
          </button>
        </div>
      </div>
    </div>
  );
}
