'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useInspectionStore } from '@/lib/inspection-store';
import type { InspectionZone, InspectionItem, InspectionStatus } from '@/lib/inspection-data';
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
  AlertCircle,
  Video,
  ExternalLink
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
  const [captureType, setCaptureType] = useState<'photo' | 'video' | 'voice'>('photo');
  const [expandedSteps, setExpandedSteps] = useState<Set<number>>(new Set());
  
  const currentResult = results[item.id];
  const currentStatus = currentResult?.status || 'pending';
  const itemMedia = media[item.id] || [];
  
  const isLastItem = itemIndex === totalItems - 1;
  
  // Swipe gesture handling
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  
  // Reset expanded steps when item changes
  useEffect(() => {
    setExpandedSteps(new Set());
  }, [item.id]);
  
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
  
  const toggleStepExpand = (idx: number) => {
    const next = new Set(expandedSteps);
    if (next.has(idx)) {
      next.delete(idx);
    } else {
      next.add(idx);
    }
    setExpandedSteps(next);
  };

  return (
    <>
      {/* Scrollable content area */}
      <div 
        ref={contentRef}
        className="flex-1 overflow-auto native-scroll"
        style={{ paddingBottom: '220px' }} // Space for fixed bottom bar
      >
        {/* Item Header */}
        <div className="px-4 py-4 border-b">
          <h2 className="text-lg font-semibold leading-tight">{item.title}</h2>
          <p className="text-sm text-muted-foreground mt-1">{item.location}</p>
          
          {/* Known Issue Banner */}
          {item.knownIssue && (
            <div className="mt-3 p-3 bg-amber-500/10 border border-amber-500/30 rounded-lg flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-amber-800 dark:text-amber-200">{item.knownIssue}</p>
            </div>
          )}
          
          {/* Manufacturer Note */}
          {item.manufacturerNote && (
            <p className="text-xs text-muted-foreground mt-2 italic">{item.manufacturerNote}</p>
          )}
          
          {/* Video Reference Link */}
          {item.videoReference && (
            <a 
              href={`https://www.brinkleyrv.com/owners-hub/model-g`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 flex items-center gap-2 text-sm text-muted-foreground active:text-foreground"
            >
              <Video className="w-4 h-4" />
              <span className="underline">{item.videoReference}</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
        
        {/* Step-by-Step Instructions */}
        <div className="px-4 py-4">
          <ol className="space-y-3">
            {item.steps.map((step, idx) => {
              const isExpanded = expandedSteps.has(idx);
              const hasDetails = step.details || step.expectedResult || step.warningNote;
              
              return (
                <li key={idx} className="border-b border-border/50 pb-3 last:border-0">
                  <button
                    onClick={() => hasDetails && toggleStepExpand(idx)}
                    className={cn(
                      "flex items-start gap-3 w-full text-left",
                      hasDetails && "active:bg-muted/50 -mx-2 px-2 py-1 rounded"
                    )}
                  >
                    <span className="w-6 h-6 rounded-full bg-muted flex items-center justify-center text-xs font-medium flex-shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium leading-relaxed">{step.instruction}</p>
                      
                      {/* Always visible details hint */}
                      {hasDetails && !isExpanded && (
                        <p className="text-xs text-muted-foreground mt-1">Tap for details</p>
                      )}
                    </div>
                  </button>
                  
                  {/* Expanded Details */}
                  {isExpanded && hasDetails && (
                    <div className="ml-9 mt-2 space-y-2">
                      {step.details && (
                        <p className="text-sm text-muted-foreground">{step.details}</p>
                      )}
                      {step.expectedResult && (
                        <div className="flex items-start gap-2">
                          <Check className="w-4 h-4 text-green-600 flex-shrink-0 mt-0.5" />
                          <p className="text-sm text-green-700 dark:text-green-400">{step.expectedResult}</p>
                        </div>
                      )}
                      {step.warningNote && (
                        <div className="flex items-start gap-2 p-2 bg-red-500/10 rounded">
                          <AlertTriangle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
                          <p className="text-sm text-red-700 dark:text-red-400 font-medium">{step.warningNote}</p>
                        </div>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
          
          {/* Reference Image */}
          {item.referenceImageUrl && (
            <div className="mt-4 border rounded-lg overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img 
                src={item.referenceImageUrl} 
                alt={item.referenceImageCaption || item.title}
                className="w-full h-auto"
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = 'none';
                }}
              />
              {item.referenceImageCaption && (
                <p className="text-xs text-muted-foreground p-2 border-t">{item.referenceImageCaption}</p>
              )}
            </div>
          )}
          
          {/* Attached Media */}
          {itemMedia.length > 0 && (
            <div className="mt-4">
              <p className="text-xs font-medium text-muted-foreground mb-2">Your photos/videos</p>
              <div className="flex gap-2 overflow-x-auto pb-2 native-scroll">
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
            </div>
          )}
          
          {/* Notes Preview */}
          {currentResult?.notes && (
            <button 
              onClick={() => setShowNotes(true)}
              className="mt-4 p-3 border rounded-lg w-full text-left active:bg-muted"
            >
              <p className="text-xs font-medium text-muted-foreground mb-1">Your notes</p>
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
