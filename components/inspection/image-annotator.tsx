'use client';

import { useState, useRef, useEffect } from 'react';
import { useInspectionStore } from '@/lib/inspection-store';
import { Button } from '@/components/ui/button';
import { X, Check, Undo, Trash2 } from 'lucide-react';

interface ImageAnnotatorProps {
  itemId: string;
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

export function ImageAnnotator({ itemId, mediaId, imageUrl, onClose }: ImageAnnotatorProps) {
  const { updateMediaAnnotation, media } = useInspectionStore();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [currentStroke, setCurrentStroke] = useState<Point[]>([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [color, setColor] = useState('#ef4444'); // Red default
  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });
  
  const colors = [
    '#ef4444', // Red
    '#f59e0b', // Amber
    '#22c55e', // Green
    '#ffffff', // White
    '#000000', // Black
  ];
  
  // Load existing annotations
  useEffect(() => {
    const mediaItem = media[itemId]?.find(m => m.id === mediaId);
    if (mediaItem?.annotations) {
      try {
        const saved = JSON.parse(mediaItem.annotations);
        setStrokes(saved);
      } catch {
        // Invalid JSON, start fresh
      }
    }
  }, [itemId, mediaId, media]);
  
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
      }
    };
    img.src = imageUrl;
  }, [imageUrl]);
  
  // Redraw canvas when strokes change
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || !imageRef.current) return;
    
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
  }, [strokes, currentStroke, color, canvasSize]);
  
  const getCanvasPoint = (e: React.TouchEvent | React.MouseEvent): Point => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    
    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    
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
    updateMediaAnnotation(itemId, mediaId, JSON.stringify(strokes));
    
    // Also update the image data URL with annotations burned in
    const canvas = canvasRef.current;
    if (canvas) {
      const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
      // The media item's dataUrl already has annotations rendered
      // We could optionally update it here
    }
    
    onClose();
  };
  
  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-4 pt-safe">
        <Button 
          variant="ghost" 
          size="icon"
          onClick={onClose}
          className="text-white h-10 w-10"
        >
          <X className="w-5 h-5" />
        </Button>
        
        <span className="text-white text-sm font-medium">Annotate</span>
        
        <Button 
          variant="ghost" 
          size="icon"
          onClick={handleSave}
          className="text-white h-10 w-10"
        >
          <Check className="w-5 h-5" />
        </Button>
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
        {/* Color Picker */}
        <div className="flex items-center justify-center gap-3 mb-4">
          {colors.map((c) => (
            <button
              key={c}
              onClick={() => setColor(c)}
              className={`w-10 h-10 rounded-full border-2 transition-transform ${
                color === c ? 'scale-110 border-white' : 'border-transparent'
              }`}
              style={{ backgroundColor: c }}
            />
          ))}
        </div>
        
        {/* Actions */}
        <div className="flex gap-3">
          <Button
            variant="outline"
            onClick={handleUndo}
            disabled={strokes.length === 0}
            className="flex-1 h-12 text-white border-white/30 bg-transparent hover:bg-white/10"
          >
            <Undo className="w-4 h-4 mr-2" />
            Undo
          </Button>
          <Button
            variant="outline"
            onClick={handleClear}
            disabled={strokes.length === 0}
            className="flex-1 h-12 text-white border-white/30 bg-transparent hover:bg-white/10"
          >
            <Trash2 className="w-4 h-4 mr-2" />
            Clear
          </Button>
        </div>
      </div>
    </div>
  );
}
