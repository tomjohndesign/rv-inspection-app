'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useInspectionStore } from '@/lib/inspection-store';
import { useSwipeBack, useNativeBack } from '@/hooks/use-native-navigation';
import type { InspectionZone, InspectionItem, InspectionStatus, InspectionStep as StepType } from '@/lib/inspection-data';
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
  const goBack = useNativeBack('/');
  const { 
    currentStepIndex,
    stepResults,
    stepMedia,
    stepNotes,
    setStepStatus, 
    nextStep,
    prevStep,
    setCurrentItem,
    completeInspection,
    getStepKey
  } = useInspectionStore();
  
  const [showMediaCapture, setShowMediaCapture] = useState(false);
  const [showNotes, setShowNotes] = useState(false);
  const [showAiAssistant, setShowAiAssistant] = useState(false);
  const [captureType, setCaptureType] = useState<'photo' | 'video'>('photo');
  
  const steps = item.steps;
  const totalSteps = steps.length;
  const currentStep = steps[currentStepIndex] || steps[0];
  
  const stepKey = getStepKey(item.id, currentStepIndex);
  const currentResult = stepResults[stepKey];
  const currentStatus = currentResult?.status || 'pending';
  const currentMedia = stepMedia[stepKey] || [];
  const currentNotes = stepNotes[stepKey] || '';
  
  const isLastStep = currentStepIndex === totalSteps - 1;
  const isLastItem = itemIndex === totalItems - 1;
  const isFirstStep = currentStepIndex === 0;
  const isFirstItem = itemIndex === 0;
  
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
        if (deltaX > 0) {
          handlePrev();
        } else {
          handleNext();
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
  }, [currentStepIndex, itemIndex]);
  
  const handleStatusSelect = (status: InspectionStatus) => {
    setStepStatus(item.id, currentStepIndex, status);
    if (status === 'concern' || status === 'fail') {
      setShowAiAssistant(true);
    }
  };
  
  const handleNext = () => {
    if (isLastStep && isLastItem) {
      completeInspection();
      router.push('/report');
    } else {
      const movedToNextItem = nextStep(totalSteps);
      if (movedToNextItem) {
        // Item changed, component will re-render with new item
      }
    }
  };
  
  const handlePrev = () => {
    if (isFirstStep && isFirstItem) {
      goBack();
      return;
    }
    prevStep();
  };
  
  // Enable swipe from left edge to go back (only on first step of first item)
  useSwipeBack(goBack, isFirstStep && isFirstItem);
  
  const openCapture = (type: 'photo' | 'video') => {
    setCaptureType(type);
    setShowMediaCapture(true);
  };

  // Calculate progress for this item
  const completedSteps = Object.keys(stepResults).filter(key => 
    key.startsWith(`${item.id}:`) && stepResults[key]?.status !== 'pending'
  ).length;

  return (
    <>
      {/* Scrollable content area */}
      <div 
        ref={contentRef}
        className="flex-1 overflow-auto native-scroll"
        style={{ paddingBottom: '200px' }}
      >
        {/* Item Context Header */}
        <div className="px-4 py-3 border-b bg-muted/30">
          <div className="flex items-center justify-between">
            <div className="flex-1 min-w-0">
              <p className="text-xs text-muted-foreground uppercase tracking-wide">{zone.name}</p>
              <h2 className="text-sm font-medium truncate">{item.title}</h2>
            </div>
            <div className="text-right flex-shrink-0 ml-3">
              <p className="text-xs text-muted-foreground">Step</p>
              <p className="text-sm font-semibold">{currentStepIndex + 1}/{totalSteps}</p>
            </div>
          </div>
          
          {/* Step Progress Bar - tappable with 44px touch targets */}
          <div className="mt-2 flex gap-1">
            {steps.map((_, idx) => {
              const key = getStepKey(item.id, idx);
              const result = stepResults[key];
              const status = result?.status || 'pending';
              
              return (
                <button
                  key={idx}
                  onClick={() => setCurrentItem(itemIndex, idx)}
                  className="flex-1 py-3 flex items-center justify-center"
                  aria-label={`Go to step ${idx + 1}`}
                >
                  <div 
                    className={cn(
                      "w-full h-1.5 rounded-full transition-colors",
                      idx === currentStepIndex && "ring-2 ring-foreground ring-offset-1 ring-offset-background",
                      status === 'pending' && "bg-muted",
                      status === 'good' && "bg-green-500",
                      status === 'concern' && "bg-amber-500",
                      status === 'fail' && "bg-red-500"
                    )}
                  />
                </button>
              );
            })}
          </div>
        </div>
        
        {/* Current Step Content */}
        <div className="px-4 py-6">
          {/* Step Number Badge */}
          <div className="flex items-center gap-3 mb-4">
            <span className="w-10 h-10 rounded-full bg-foreground text-background flex items-center justify-center text-lg font-bold flex-shrink-0">
              {currentStepIndex + 1}
            </span>
            <div className="text-xs text-muted-foreground">
              {isFirstStep ? 'First step' : isLastStep ? 'Final step for this item' : `Step ${currentStepIndex + 1} of ${totalSteps}`}
            </div>
          </div>
          
          {/* Main Instruction */}
          <h3 className="text-xl font-semibold leading-relaxed mb-4">
            {currentStep.instruction}
          </h3>
          
          {/* Details */}
          {currentStep.details && (
            <p className="text-base text-muted-foreground mb-4 leading-relaxed">
              {currentStep.details}
            </p>
          )}
          
          {/* Expected Result */}
          {currentStep.expectedResult && (
            <div className="p-4 bg-green-500/10 border border-green-500/30 rounded-lg mb-4">
              <div className="flex items-start gap-3">
                <Check className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-green-700 dark:text-green-400 mb-1">Expected Result</p>
                  <p className="text-sm text-green-800 dark:text-green-300">{currentStep.expectedResult}</p>
                </div>
              </div>
            </div>
          )}
          
          {/* Warning Note */}
          {currentStep.warningNote && (
            <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-lg mb-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-red-700 dark:text-red-400 mb-1">Warning</p>
                  <p className="text-sm text-red-800 dark:text-red-300">{currentStep.warningNote}</p>
                </div>
              </div>
            </div>
          )}
          
          {/* Reference Image for Step */}
          {currentStep.referenceImageUrl && (
            <div className="border rounded-lg overflow-hidden mb-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img 
                src={currentStep.referenceImageUrl} 
                alt="Reference"
                className="w-full h-auto"
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = 'none';
                }}
              />
              {currentStep.referenceImageCaption && (
                <p className="text-xs text-muted-foreground p-3 border-t bg-muted/30">
                  {currentStep.referenceImageCaption}
                </p>
              )}
            </div>
          )}
          
          {/* Known Issue Alert */}
          {item.knownIssue && isFirstStep && (
            <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-lg mb-4">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-amber-700 dark:text-amber-400 mb-1">Known Issue</p>
                  <p className="text-sm text-amber-800 dark:text-amber-300">{item.knownIssue}</p>
                </div>
              </div>
            </div>
          )}
          
          {/* Video Reference */}
          {item.videoReference && isFirstStep && (
            <a 
              href={`https://www.brinkleyrv.com/owners-hub/model-g`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 text-sm text-muted-foreground mb-4 active:text-foreground"
            >
              <Video className="w-4 h-4" />
              <span className="underline">{item.videoReference}</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
          
          {/* Attached Media for this step */}
          {currentMedia.length > 0 && (
            <div className="mb-4">
              <p className="text-xs font-medium text-muted-foreground mb-2">Your documentation</p>
              <div className="flex gap-2 overflow-x-auto pb-2 native-scroll">
                {currentMedia.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => {
                      if (m.type === 'photo') {
                        openCapture('photo');
                      }
                    }}
                    className="w-20 h-20 rounded-lg bg-muted flex-shrink-0 overflow-hidden border-2 border-foreground/20 active:opacity-70"
                  >
                    {m.type === 'photo' && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={m.dataUrl} alt="" className="w-full h-full object-cover" />
                    )}
                    {m.type === 'video' && (
                      <div className="w-full h-full flex items-center justify-center text-xs text-muted-foreground">VID</div>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}
          
          {/* Notes for this step */}
          {currentNotes && (
            <button 
              onClick={() => setShowNotes(true)}
              className="p-4 border rounded-lg w-full text-left active:bg-muted mb-4"
            >
              <p className="text-xs font-medium text-muted-foreground mb-1">Your notes</p>
              <p className="text-sm whitespace-pre-wrap line-clamp-3">{currentNotes}</p>
            </button>
          )}
        </div>
      </div>
      
      {/* Fixed Bottom Action Bar */}
      <div className="bottom-bar px-4 py-3">
        {/* Status indicator */}
        {currentStatus !== 'pending' && (
          <div className={cn(
            "mb-3 px-3 py-2 rounded-lg text-center text-sm font-medium",
            currentStatus === 'good' && "bg-green-500/20 text-green-700 dark:text-green-400",
            currentStatus === 'concern' && "bg-amber-500/20 text-amber-700 dark:text-amber-400",
            currentStatus === 'fail' && "bg-red-500/20 text-red-700 dark:text-red-400"
          )}>
            {currentStatus === 'good' && 'Marked as Good'}
            {currentStatus === 'concern' && 'Marked as Concern'}
            {currentStatus === 'fail' && 'Marked as Fail'}
          </div>
        )}
        
        {/* Rating Buttons */}
        <div className="flex gap-2 mb-3">
          <button
            onClick={() => handleStatusSelect('good')}
            className={cn(
              "flex-1 h-14 rounded-lg border-2 flex items-center justify-center gap-2 text-base font-medium transition-colors active:scale-[0.98]",
              currentStatus === 'good' 
                ? "border-green-600 bg-green-600 text-white" 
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
                ? "border-amber-600 bg-amber-600 text-white" 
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
                ? "border-red-600 bg-red-600 text-white" 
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
            className="flex-1 h-11 rounded-lg border flex items-center justify-center gap-2 active:bg-muted"
          >
            <Camera className="w-5 h-5" />
            <span className="text-sm">Photo</span>
          </button>
          <button
            onClick={() => setShowNotes(true)}
            className="flex-1 h-11 rounded-lg border flex items-center justify-center gap-2 active:bg-muted"
          >
            <MessageSquare className="w-5 h-5" />
            <span className="text-sm">Note</span>
          </button>
          <button
            onClick={() => setShowAiAssistant(true)}
            className="flex-1 h-11 rounded-lg border flex items-center justify-center gap-2 active:bg-muted"
          >
            <Sparkles className="w-5 h-5" />
            <span className="text-sm">Help</span>
          </button>
        </div>
        
        {/* Navigation */}
        <div className="flex gap-2">
          <button
            onClick={handlePrev}
            className="h-12 px-4 rounded-lg border flex items-center justify-center active:bg-muted"
            aria-label={isFirstStep && isFirstItem ? "Go back" : "Previous step"}
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          
          <button
            onClick={handleNext}
            className="flex-1 h-12 rounded-lg bg-foreground text-background font-medium flex items-center justify-center gap-1 active:opacity-90"
          >
            {isLastStep && isLastItem ? 'Finish Inspection' : isLastStep ? 'Next Item' : 'Confirm & Continue'}
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>
      
      {/* Modals */}
      {showMediaCapture && (
        <MediaCapture 
          itemId={item.id}
          stepIndex={currentStepIndex}
          type={captureType}
          onClose={() => setShowMediaCapture(false)}
        />
      )}
      
      {showNotes && (
        <NotesInput 
          itemId={item.id}
          stepIndex={currentStepIndex}
          onClose={() => setShowNotes(false)}
        />
      )}
      
      {showAiAssistant && (
        <AiAssistant 
          item={item}
          zone={zone}
          stepIndex={currentStepIndex}
          currentStep={currentStep}
          onClose={() => setShowAiAssistant(false)}
        />
      )}
    </>
  );
}
