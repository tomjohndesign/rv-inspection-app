'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { 
  ChevronLeft, 
  Check, 
  AlertTriangle, 
  X,
  MapPin,
  Menu,
  MessageCircle,
  Camera,
  Mic,
  Lightbulb,
  HelpCircle
} from 'lucide-react';
import {
  getInitialPosition,
  getStepAtPosition,
  getNextPosition,
  getPreviousPosition,
  positionToString,
  stringToPosition,
  getAllZones,
  type StepPosition,
  type CurrentStepData,
} from '@/lib/step-navigator';
import { useChatInspectionStore, type Rating } from '@/lib/chat-inspection-store';
import Link from 'next/link';

type SwipeDirection = 'none' | 'left' | 'right' | 'up' | 'down';
type InputMode = 'none' | 'concern' | 'fail' | 'chat';

// Haptic feedback helper
function triggerHaptic(style: 'light' | 'medium' | 'heavy' | 'success' | 'error' = 'light') {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    const patterns: Record<string, number | number[]> = {
      light: 10,
      medium: 20,
      heavy: 30,
      success: [10, 50, 20],
      error: [30, 50, 30, 50, 30],
    };
    navigator.vibrate(patterns[style]);
  }
}

export default function InspectPage() {
  const [position, setPosition] = useState<StepPosition>(getInitialPosition());
  const [stepData, setStepData] = useState<CurrentStepData | null>(null);
  const [inputMode, setInputMode] = useState<InputMode>('none');
  const [explanation, setExplanation] = useState('');
  const [showZoneNav, setShowZoneNav] = useState(false);
  
  // Swipe state
  const [swipeOffset, setSwipeOffset] = useState({ x: 0, y: 0 });
  const [swipeDirection, setSwipeDirection] = useState<SwipeDirection>('none');
  const [isDragging, setIsDragging] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const startPos = useRef({ x: 0, y: 0 });
  const currentPos = useRef({ x: 0, y: 0 });

  const { 
    sessionId, 
    startSession, 
    confirmRating, 
    getResult,
  } = useChatInspectionStore();

  // Load step data when position changes
  useEffect(() => {
    const data = getStepAtPosition(position);
    setStepData(data);
    setInputMode('none');
    setExplanation('');
    setSwipeOffset({ x: 0, y: 0 });
    setSwipeDirection('none');
  }, [position]);

  // Initialize session if needed
  useEffect(() => {
    if (!sessionId) {
      startSession();
    }
  }, [sessionId, startSession]);

  // Save position to localStorage
  useEffect(() => {
    localStorage.setItem('inspection-position', positionToString(position));
  }, [position]);

  // Restore position from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem('inspection-position');
    if (saved) {
      const restored = stringToPosition(saved);
      if (restored) setPosition(restored);
    }
  }, []);

  const handlePass = useCallback(() => {
    if (!stepData) return;
    triggerHaptic('success');
    confirmRating(stepData.item.id, stepData.position.stepIndex, 'good');
    
    const next = getNextPosition(position);
    if (next) {
      setPosition(next);
    }
  }, [stepData, position, confirmRating]);

  const handleFail = useCallback(() => {
    triggerHaptic('error');
    setInputMode('fail');
  }, []);

  const handleOpenChat = useCallback(() => {
    triggerHaptic('medium');
    setInputMode('chat');
  }, []);

  const handleOpenCamera = useCallback(() => {
    triggerHaptic('light');
    // TODO: Implement camera
  }, []);

  const handleSubmitExplanation = useCallback(() => {
    if (!stepData) return;
    const rating: Rating = inputMode === 'concern' ? 'concern' : 'fail';
    confirmRating(stepData.item.id, stepData.position.stepIndex, rating, explanation);
    
    const next = getNextPosition(position);
    if (next) {
      setPosition(next);
    }
    setInputMode('none');
    setExplanation('');
  }, [stepData, inputMode, explanation, position, confirmRating]);

  const handlePrevious = useCallback(() => {
    triggerHaptic('light');
    const prev = getPreviousPosition(position);
    if (prev) setPosition(prev);
  }, [position]);

  const navigateToZone = useCallback((zoneIndex: number) => {
    setPosition({ zoneIndex, itemIndex: 0, stepIndex: 0 });
    setShowZoneNav(false);
  }, []);

  // Swipe gesture handlers
  const handleTouchStart = useCallback((e: React.TouchEvent | React.MouseEvent) => {
    if (inputMode !== 'none') return;
    
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    
    startPos.current = { x: clientX, y: clientY };
    currentPos.current = { x: clientX, y: clientY };
    setIsDragging(true);
  }, [inputMode]);

  const handleTouchMove = useCallback((e: React.TouchEvent | React.MouseEvent) => {
    if (!isDragging || inputMode !== 'none') return;
    
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    
    currentPos.current = { x: clientX, y: clientY };
    
    const deltaX = clientX - startPos.current.x;
    const deltaY = clientY - startPos.current.y;
    
    setSwipeOffset({ x: deltaX, y: deltaY });
    
    // Determine swipe direction based on threshold
    const threshold = 30;
    const absX = Math.abs(deltaX);
    const absY = Math.abs(deltaY);
    
    if (absX > threshold || absY > threshold) {
      if (absX > absY) {
        setSwipeDirection(deltaX > 0 ? 'right' : 'left');
      } else {
        setSwipeDirection(deltaY > 0 ? 'down' : 'up');
      }
    } else {
      setSwipeDirection('none');
    }
  }, [isDragging, inputMode]);

  const handleTouchEnd = useCallback(() => {
    if (!isDragging) return;
    setIsDragging(false);
    
    const deltaX = currentPos.current.x - startPos.current.x;
    const deltaY = currentPos.current.y - startPos.current.y;
    const absX = Math.abs(deltaX);
    const absY = Math.abs(deltaY);
    
    const swipeThreshold = 100;
    
    // Process swipe action
    if (absX > swipeThreshold && absX > absY) {
      if (deltaX > 0) {
        // Swipe right = Pass
        handlePass();
      } else {
        // Swipe left = Fail
        handleFail();
      }
    } else if (absY > swipeThreshold && absY > absX) {
      if (deltaY < 0) {
        // Swipe up = Chat
        handleOpenChat();
      } else {
        // Swipe down = Camera
        handleOpenCamera();
      }
    }
    
    // Reset swipe state
    setSwipeOffset({ x: 0, y: 0 });
    setSwipeDirection('none');
  }, [isDragging, handlePass, handleFail, handleOpenChat, handleOpenCamera]);

  // Get current step result if exists
  const currentResult = stepData ? getResult(stepData.item.id, stepData.position.stepIndex) : undefined;

  if (!stepData) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-foreground">Loading inspection data...</p>
      </div>
    );
  }

  const zones = getAllZones();
  
  // Calculate card transform based on swipe
  const rotation = swipeOffset.x * 0.05;
  const cardTransform = isDragging 
    ? `translate(${swipeOffset.x}px, ${swipeOffset.y}px) rotate(${rotation}deg)`
    : 'translate(0, 0) rotate(0)';
  
  // Calculate overlay opacity based on swipe distance
  const passOpacity = Math.min(Math.max(swipeOffset.x / 150, 0), 1);
  const failOpacity = Math.min(Math.max(-swipeOffset.x / 150, 0), 1);

  return (
    <div className="min-h-screen bg-background flex flex-col select-none">
      {/* Header */}
      <header className="flex-shrink-0 px-4 py-3 flex items-center justify-between">
        <button 
          onClick={() => setShowZoneNav(!showZoneNav)}
          className="w-10 h-10 flex items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
        >
          <Menu className="w-5 h-5" />
        </button>
        
        <div className="text-center">
          <p className="text-sm text-muted-foreground">
            {stepData.zone.shortName}
          </p>
        </div>

        <Link 
          href="/chat" 
          className="w-10 h-10 flex items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
        >
          <MessageCircle className="w-5 h-5" />
        </Link>
      </header>

      {/* Previous Button + Title */}
      <div className="flex-shrink-0 px-4 pb-2">
        <div className="flex items-center gap-2 mb-2">
          <button
            onClick={handlePrevious}
            disabled={stepData.isFirstStep}
            className="text-muted-foreground hover:text-foreground disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        </div>
        
        <h1 className="text-2xl font-bold text-foreground leading-tight">
          {stepData.item.title}
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Step {stepData.stepNumber} of {stepData.totalStepsInItem}
        </p>
      </div>

      {/* Zone Navigation Dropdown */}
      {showZoneNav && (
        <div className="absolute top-16 left-4 right-4 z-50 border border-border bg-card rounded-lg shadow-lg max-h-64 overflow-y-auto">
          {zones.map((zone, idx) => (
            <button
              key={zone.id}
              onClick={() => navigateToZone(idx)}
              className={`w-full text-left px-4 py-3 text-sm hover:bg-secondary transition-colors border-b border-border last:border-b-0 ${
                idx === position.zoneIndex ? 'bg-secondary text-foreground' : 'text-muted-foreground'
              }`}
            >
              {zone.name}
            </button>
          ))}
        </div>
      )}

      {/* Main Content - Swipeable Card Area */}
      <main className="flex-1 px-4 py-4 overflow-hidden relative">
        {/* Pass/Fail Overlays */}
        <div 
          className="absolute inset-0 flex items-center justify-center pointer-events-none z-10 transition-opacity"
          style={{ opacity: passOpacity }}
        >
          <div className="text-center">
            <p className="text-4xl font-bold text-green-500 mb-2">Pass</p>
            <Check className="w-16 h-16 text-green-500 mx-auto" />
          </div>
        </div>
        
        <div 
          className="absolute inset-0 flex items-center justify-center pointer-events-none z-10 transition-opacity"
          style={{ opacity: failOpacity }}
        >
          <div className="text-center">
            <p className="text-4xl font-bold text-red-500 mb-2">Fail</p>
            <X className="w-16 h-16 text-red-500 mx-auto" />
          </div>
        </div>

        {/* Swipeable Card */}
        <div
          ref={cardRef}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onMouseDown={handleTouchStart}
          onMouseMove={isDragging ? handleTouchMove : undefined}
          onMouseUp={handleTouchEnd}
          onMouseLeave={isDragging ? handleTouchEnd : undefined}
          className="bg-card border border-border rounded-2xl p-5 h-full flex flex-col cursor-grab active:cursor-grabbing touch-none"
          style={{
            transform: cardTransform,
            transition: isDragging ? 'none' : 'transform 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          }}
        >
          {/* Location Badge */}
          <div className="flex items-center gap-2 bg-secondary/50 rounded-full px-3 py-2 mb-4 self-start">
            <MapPin className="w-4 h-4 text-muted-foreground flex-shrink-0" />
            <p className="text-xs text-muted-foreground">{stepData.item.location}</p>
          </div>

          {/* Main Instruction */}
          <h2 className="text-2xl font-semibold text-foreground leading-snug mb-3">
            {stepData.step.instruction}
          </h2>

          {/* Details */}
          {stepData.step.details && (
            <p className="text-sm text-muted-foreground leading-relaxed mb-4">
              {stepData.step.details}
            </p>
          )}

          {/* Warning Note */}
          {stepData.step.warningNote && (
            <div className="flex items-start gap-2 p-3 bg-warning/10 rounded-lg mb-4">
              <AlertTriangle className="w-4 h-4 text-warning mt-0.5 flex-shrink-0" />
              <p className="text-xs text-warning">{stepData.step.warningNote}</p>
            </div>
          )}

          {/* Spacer */}
          <div className="flex-1" />

          {/* Current Result Badge */}
          {currentResult && (
            <div className={`inline-flex items-center gap-2 px-3 py-2 mb-4 text-sm rounded-lg self-start ${
              currentResult.rating === 'good' 
                ? 'bg-green-500/20 text-green-500' 
                : currentResult.rating === 'concern'
                ? 'bg-yellow-500/20 text-yellow-500'
                : 'bg-red-500/20 text-red-500'
            }`}>
              {currentResult.rating === 'good' && <Check className="w-4 h-4" />}
              {currentResult.rating === 'concern' && <AlertTriangle className="w-4 h-4" />}
              {currentResult.rating === 'fail' && <X className="w-4 h-4" />}
              <span className="capitalize">{currentResult.rating}</span>
            </div>
          )}

          {/* Card Action Buttons */}
          <div className="flex items-center justify-center gap-4 mt-auto pt-4">
            <button 
              onClick={handleOpenCamera}
              className="w-14 h-14 flex items-center justify-center rounded-xl border border-border text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
            >
              <Camera className="w-5 h-5" />
            </button>
            <button 
              className="w-14 h-14 flex items-center justify-center rounded-xl border border-border text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
            >
              <Mic className="w-5 h-5" />
            </button>
            <button 
              className="w-14 h-14 flex items-center justify-center rounded-xl border border-border text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
            >
              <Lightbulb className="w-5 h-5" />
            </button>
          </div>
        </div>
      </main>

      {/* Expected Result */}
      {stepData.step.expectedResult && (
        <div className="flex-shrink-0 px-4 pb-2">
          <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Expected result</p>
          <p className="text-sm text-foreground">{stepData.step.expectedResult}</p>
        </div>
      )}

      {/* Bottom Action Area */}
      <div className="flex-shrink-0 px-4 pt-4 pb-8 md:pb-6">
        {inputMode === 'none' ? (
          <div className="flex items-center gap-3">
            {/* Fail Button */}
            <Button
              onClick={handleFail}
              variant="outline"
              className="flex-1 h-14 border-border text-foreground hover:bg-secondary font-medium rounded-xl"
            >
              <X className="w-5 h-5 mr-2" />
              Fail
            </Button>

            {/* Help/Skip Button */}
            <Button
              onClick={handleOpenChat}
              variant="outline"
              className="w-14 h-14 border-border text-muted-foreground hover:text-foreground hover:bg-secondary rounded-xl p-0"
            >
              <HelpCircle className="w-5 h-5" />
            </Button>

            {/* Pass Button */}
            <Button
              onClick={handlePass}
              variant="outline"
              className="flex-1 h-14 border-border text-foreground hover:bg-secondary font-medium rounded-xl"
            >
              <Check className="w-5 h-5 mr-2" />
              Pass
            </Button>
          </div>
        ) : inputMode === 'chat' ? (
          <div className="space-y-4">
            {/* Chat Input */}
            <div className="bg-card border border-border rounded-2xl p-4">
              <div className="flex items-center gap-2 bg-secondary rounded-full px-3 py-2 mb-3 self-start inline-flex">
                <span className="text-xs text-foreground">
                  I have a question about the {stepData.item.title}
                </span>
              </div>
              <p className="text-muted-foreground mb-3">What do you need help with?</p>
              <div className="flex gap-2">
                <Textarea
                  value={explanation}
                  onChange={(e) => setExplanation(e.target.value)}
                  placeholder="Type your question..."
                  className="min-h-12 bg-input border-border text-foreground placeholder:text-muted-foreground rounded-xl resize-none"
                />
                <Button
                  onClick={() => {
                    // TODO: Send to chat
                    setInputMode('none');
                    setExplanation('');
                  }}
                  className="h-12 w-12 rounded-xl bg-foreground text-background hover:bg-foreground/90 p-0"
                >
                  <ChevronLeft className="w-5 h-5 rotate-180" />
                </Button>
              </div>
            </div>
            <Button
              onClick={() => setInputMode('none')}
              variant="ghost"
              className="w-full text-muted-foreground"
            >
              Cancel
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Fail Explanation Input */}
            <div>
              <p className="text-sm font-medium mb-2 text-red-500">
                Describe what failed:
              </p>
              <Textarea
                value={explanation}
                onChange={(e) => setExplanation(e.target.value)}
                placeholder="What is wrong? Be specific about the failure..."
                className="min-h-24 bg-input border-border text-foreground placeholder:text-muted-foreground rounded-xl"
                autoFocus
              />
            </div>

            <div className="flex gap-3">
              <Button
                onClick={() => setInputMode('none')}
                variant="ghost"
                className="flex-1 h-12 rounded-xl"
              >
                Cancel
              </Button>
              <Button
                onClick={handleSubmitExplanation}
                className="flex-1 h-12 bg-red-500 hover:bg-red-600 text-white rounded-xl"
              >
                Save Failure
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
