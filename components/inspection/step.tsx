'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useInspectionStore } from '@/lib/inspection-store';
import type { InspectionZone, InspectionItem, InspectionStatus } from '@/lib/inspection-data';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { 
  Check, 
  AlertTriangle, 
  X, 
  ChevronLeft, 
  ChevronRight,
  Camera,
  MessageSquare,
  Sparkles,
  Info
} from 'lucide-react';
import { MediaCapture } from './media-capture';
import { NotesInput } from './notes-input';
import { AiAssistant } from './ai-assistant';

interface InspectionStepProps {
  zone: InspectionZone;
  item: InspectionItem;
  itemIndex: number;
  totalItems: number;
}

export function InspectionStep({ zone, item, itemIndex, totalItems }: InspectionStepProps) {
  const router = useRouter();
  const { 
    results, 
    media,
    setItemStatus, 
    nextItem, 
    prevItem,
    completeInspection 
  } = useInspectionStore();
  
  const [showMediaCapture, setShowMediaCapture] = useState(false);
  const [showNotes, setShowNotes] = useState(false);
  const [showAiAssistant, setShowAiAssistant] = useState(false);
  const [showGuidance, setShowGuidance] = useState(false);
  const [captureType, setCaptureType] = useState<'photo' | 'video' | 'voice'>('photo');
  
  const currentResult = results[item.id];
  const currentStatus = currentResult?.status || 'pending';
  const itemMedia = media[item.id] || [];
  
  const isLastItem = itemIndex === totalItems - 1;
  
  // Swipe gesture handling
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    const content = contentRef.current;
    if (!content) return;
    
    const handleTouchStart = (e: TouchEvent) => {
      touchStartX.current = e.touches[0].clientX;
      touchStartY.current = e.touches[0].clientY;
    };
    
    const handleTouchEnd = (e: TouchEvent) => {
      if (touchStartX.current === null || touchStartY.current === null) return;
      
      const deltaX = e.changedTouches[0].clientX - touchStartX.current;
      const deltaY = Math.abs(e.changedTouches[0].clientY - touchStartY.current);
      
      // Horizontal swipe: >100px X, <60px Y
      if (Math.abs(deltaX) > 100 && deltaY < 60) {
        if (deltaX > 0 && itemIndex > 0) {
          prevItem();
        } else if (deltaX < 0 && !isLastItem) {
          nextItem();
        }
      }
      
      touchStartX.current = null;
      touchStartY.current = null;
    };
    
    content.addEventListener('touchstart', handleTouchStart, { passive: true });
    content.addEventListener('touchend', handleTouchEnd, { passive: true });
    
    return () => {
      content.removeEventListener('touchstart', handleTouchStart);
      content.removeEventListener('touchend', handleTouchEnd);
    };
  }, [itemIndex, isLastItem, nextItem, prevItem]);
  
  const handleStatusSelect = (status: InspectionStatus) => {
    setItemStatus(item.id, status);
    if (status === 'concern' || status === 'fail') {
      setShowAiAssistant(true);
    }
  };
  
  const handleNext = () => {
    if (isLastItem) {
      completeInspection();
      router.push('/report');
    } else {
      nextItem();
    }
  };
  
  const handlePrev = () => {
    if (itemIndex > 0) {
      prevItem();
    }
  };
  
  const openCapture = (type: 'photo' | 'video' | 'voice') => {
    setCaptureType(type);
    setShowMediaCapture(true);
  };

  return (
    <>
      {/* Scrollable content area */}
      <div 
        ref={contentRef}
        className="flex-1 overflow-auto native-scroll"
        style={{ paddingBottom: '220px' }} // Space for fixed bottom bar
      >
        {/* Item Title */}
        <div className="px-4 py-4 border-b">
          <h2 className="text-lg font-semibold leading-tight">{item.title}</h2>
          {item.knownIssue && (
            <p className="text-xs text-muted-foreground mt-1">Known issue flagged</p>
          )}
        </div>
        
        {/* Checkpoints */}
        <div className="px-4 py-4">
          <ul className="space-y-3">
            {item.checkPoints.map((point, idx) => (
              <li key={idx} className="flex items-start gap-3">
                <span className="w-5 h-5 rounded-full border flex items-center justify-center text-xs flex-shrink-0 mt-0.5">
                  {idx + 1}
                </span>
                <span className="text-sm leading-relaxed">{point}</span>
              </li>
            ))}
          </ul>
          
          {/* Guidance Toggle */}
          <button
            onClick={() => setShowGuidance(!showGuidance)}
            className="flex items-center gap-2 mt-4 text-sm text-muted-foreground touch-target"
          >
            <Info className="w-4 h-4" />
            {showGuidance ? 'Hide guidance' : 'Show guidance'}
          </button>
          
          {showGuidance && (
            <div className="mt-3 p-3 bg-muted rounded-lg">
              <p className="text-sm leading-relaxed">{item.guidance}</p>
              {item.knownIssue && (
                <p className="text-sm leading-relaxed mt-2 pt-2 border-t border-border">
                  <span className="font-medium">Known issue:</span> {item.knownIssue}
                </p>
              )}
            </div>
          )}
          
          {/* Attached Media */}
          {itemMedia.length > 0 && (
            <div className="mt-4 flex gap-2 overflow-x-auto pb-2 native-scroll">
              {itemMedia.map((m) => (
                <button
                  key={m.id}
                  onClick={() => {
                    if (m.type === 'photo') {
                      setCaptureType('photo');
                      setShowMediaCapture(true);
                    }
                  }}
                  className="w-16 h-16 rounded-lg bg-muted flex-shrink-0 overflow-hidden border active:opacity-70"
                >
                  {m.type === 'photo' && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={m.dataUrl} alt="" className="w-full h-full object-cover" />
                  )}
                  {m.type === 'video' && (
                    <div className="w-full h-full flex items-center justify-center text-xs text-muted-foreground">VID</div>
                  )}
                  {m.type === 'voice' && (
                    <div className="w-full h-full flex items-center justify-center text-xs text-muted-foreground">REC</div>
                  )}
                </button>
              ))}
            </div>
          )}
          
          {/* Notes Preview */}
          {currentResult?.notes && (
            <button 
              onClick={() => setShowNotes(true)}
              className="mt-4 p-3 border rounded-lg w-full text-left active:bg-muted"
            >
              <p className="text-sm whitespace-pre-wrap line-clamp-3">{currentResult.notes}</p>
            </button>
          )}
        </div>
      </div>
      
      {/* Fixed Bottom Action Bar */}
      <div className="bottom-bar px-4 py-3">
        {/* Rating Buttons - Large touch targets */}
        <div className="flex gap-2 mb-3">
          <button
            onClick={() => handleStatusSelect('good')}
            className={cn(
              "flex-1 h-14 rounded-lg border-2 flex items-center justify-center gap-2 text-base font-medium transition-colors active:scale-[0.98]",
              currentStatus === 'good' 
                ? "border-foreground bg-foreground text-background" 
                : "border-border"
            )}
          >
            <Check className="w-5 h-5" />
            Good
          </button>
          <button
            onClick={() => handleStatusSelect('concern')}
            className={cn(
              "flex-1 h-14 rounded-lg border-2 flex items-center justify-center gap-2 text-base font-medium transition-colors active:scale-[0.98]",
              currentStatus === 'concern' 
                ? "border-foreground bg-foreground text-background" 
                : "border-border"
            )}
          >
            <AlertTriangle className="w-5 h-5" />
            Concern
          </button>
          <button
            onClick={() => handleStatusSelect('fail')}
            className={cn(
              "flex-1 h-14 rounded-lg border-2 flex items-center justify-center gap-2 text-base font-medium transition-colors active:scale-[0.98]",
              currentStatus === 'fail' 
                ? "border-foreground bg-foreground text-background" 
                : "border-border"
            )}
          >
            <X className="w-5 h-5" />
            Fail
          </button>
        </div>
        
        {/* Tools Row */}
        <div className="flex gap-2 mb-3">
          <button
            onClick={() => openCapture('photo')}
            className="flex-1 h-11 rounded-lg border flex items-center justify-center active:bg-muted"
          >
            <Camera className="w-5 h-5" />
          </button>
          <button
            onClick={() => setShowNotes(true)}
            className="flex-1 h-11 rounded-lg border flex items-center justify-center active:bg-muted"
          >
            <MessageSquare className="w-5 h-5" />
          </button>
          <button
            onClick={() => setShowAiAssistant(true)}
            className="flex-1 h-11 rounded-lg border flex items-center justify-center active:bg-muted"
          >
            <Sparkles className="w-5 h-5" />
          </button>
        </div>
        
        {/* Navigation - Primary action */}
        <div className="flex gap-2">
          <button
            onClick={handlePrev}
            disabled={itemIndex === 0}
            className={cn(
              "h-12 px-4 rounded-lg border flex items-center justify-center active:bg-muted",
              itemIndex === 0 && "opacity-30"
            )}
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          
          <button
            onClick={handleNext}
            className="flex-1 h-12 rounded-lg bg-foreground text-background font-medium flex items-center justify-center gap-1 active:opacity-90"
          >
            {isLastItem ? 'Finish' : 'Next'}
            {!isLastItem && <ChevronRight className="w-5 h-5" />}
          </button>
        </div>
      </div>
      
      {/* Modals */}
      {showMediaCapture && (
        <MediaCapture 
          itemId={item.id}
          type={captureType}
          onClose={() => setShowMediaCapture(false)}
        />
      )}
      
      {showNotes && (
        <NotesInput 
          itemId={item.id}
          onClose={() => setShowNotes(false)}
        />
      )}
      
      {showAiAssistant && (
        <AiAssistant 
          item={item}
          zone={zone}
          onClose={() => setShowAiAssistant(false)}
        />
      )}
    </>
  );
}
