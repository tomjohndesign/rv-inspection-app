'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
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
  Flashlight,
  HelpCircle,
  Trash2,
  Pencil,
  ArrowUp,
  ChevronRight,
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

type InputMode = 'none' | 'fail' | 'chat' | 'camera' | 'voice';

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
  const [chatMessage, setChatMessage] = useState('');
  const [showDrawer, setShowDrawer] = useState(false);
  const [photos, setPhotos] = useState<string[]>([]);
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [voiceNote, setVoiceNote] = useState('');
  const [flashlightOn, setFlashlightOn] = useState(false);
  
  // Card animation state
  const [cardState, setCardState] = useState<'idle' | 'swiping' | 'exiting' | 'entering'>('idle');
  const [exitDirection, setExitDirection] = useState<'left' | 'right' | null>(null);
  
  // Swipe state
  const [swipeOffset, setSwipeOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const startPos = useRef({ x: 0, y: 0 });
  const currentPos = useRef({ x: 0, y: 0 });
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { 
    sessionId, 
    startSession, 
    confirmRating, 
    getResult,
    results,
  } = useChatInspectionStore();

  // Load step data when position changes
  useEffect(() => {
    const data = getStepAtPosition(position);
    setStepData(data);
    setInputMode('none');
    setExplanation('');
    setChatMessage('');
    setSwipeOffset({ x: 0, y: 0 });
    setPhotos([]);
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

  const advanceToNextStep = useCallback((direction: 'left' | 'right') => {
    setExitDirection(direction);
    setCardState('exiting');
    
    setTimeout(() => {
      const next = getNextPosition(position);
      if (next) {
        setPosition(next);
      }
      setCardState('entering');
      setExitDirection(null);
      
      setTimeout(() => {
        setCardState('idle');
      }, 300);
    }, 400);
  }, [position]);

  const handlePass = useCallback(() => {
    if (!stepData) return;
    triggerHaptic('success');
    confirmRating(stepData.item.id, stepData.position.stepIndex, 'good');
    advanceToNextStep('right');
  }, [stepData, confirmRating, advanceToNextStep]);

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
    setInputMode('camera');
  }, []);

  const handleStartVoice = useCallback(() => {
    triggerHaptic('light');
    setInputMode('voice');
    setIsRecording(true);
    // In a real app, start speech recognition here
  }, []);

  const handleToggleFlashlight = useCallback(async () => {
    triggerHaptic('light');
    try {
      // Try to access the torch via MediaDevices API
      if ('mediaDevices' in navigator && 'getUserMedia' in navigator.mediaDevices) {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' }
        });
        const track = stream.getVideoTracks()[0];
        const capabilities = track.getCapabilities() as MediaTrackCapabilities & { torch?: boolean };
        if (capabilities.torch) {
          await track.applyConstraints({
            advanced: [{ torch: !flashlightOn } as MediaTrackConstraints]
          });
          setFlashlightOn(!flashlightOn);
        } else {
          // Torch not supported
          alert('Flashlight not available on this device');
        }
      }
    } catch {
      alert('Could not access flashlight');
    }
  }, [flashlightOn]);

  const handleSubmitFail = useCallback(() => {
    if (!stepData) return;
    confirmRating(stepData.item.id, stepData.position.stepIndex, 'fail', explanation);
    advanceToNextStep('left');
    setInputMode('none');
    setExplanation('');
  }, [stepData, explanation, confirmRating, advanceToNextStep]);

  const handlePrevious = useCallback(() => {
    triggerHaptic('light');
    const prev = getPreviousPosition(position);
    if (prev) setPosition(prev);
  }, [position]);

  

  const handlePhotoCapture = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      Array.from(files).forEach(file => {
        const reader = new FileReader();
        reader.onload = (e) => {
          if (e.target?.result) {
            setPhotos(prev => [...prev, e.target!.result as string]);
          }
        };
        reader.readAsDataURL(file);
      });
    }
  }, []);

  const handleDeletePhoto = useCallback((index: number) => {
    setPhotos(prev => prev.filter((_, i) => i !== index));
    setSelectedPhoto(null);
  }, []);

  // Swipe gesture handlers
  const handleTouchStart = useCallback((e: React.TouchEvent | React.MouseEvent) => {
    if (inputMode !== 'none' || cardState !== 'idle') return;
    
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    
    startPos.current = { x: clientX, y: clientY };
    currentPos.current = { x: clientX, y: clientY };
    setIsDragging(true);
    setCardState('swiping');
  }, [inputMode, cardState]);

  const handleTouchMove = useCallback((e: React.TouchEvent | React.MouseEvent) => {
    if (!isDragging || inputMode !== 'none') return;
    
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    
    currentPos.current = { x: clientX, y: clientY };
    
    const deltaX = clientX - startPos.current.x;
    const deltaY = clientY - startPos.current.y;
    
    setSwipeOffset({ x: deltaX, y: deltaY });
  }, [isDragging, inputMode]);

  const handleTouchEnd = useCallback(() => {
    if (!isDragging) return;
    setIsDragging(false);
    
    const deltaX = currentPos.current.x - startPos.current.x;
    const deltaY = currentPos.current.y - startPos.current.y;
    const absX = Math.abs(deltaX);
    const absY = Math.abs(deltaY);
    
    const swipeThreshold = 120;
    
    // Process swipe action
    if (absX > swipeThreshold && absX > absY) {
      if (deltaX > 0) {
        // Swipe right = Pass
        handlePass();
        return;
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
    setCardState('idle');
  }, [isDragging, handlePass, handleFail, handleOpenChat, handleOpenCamera]);

  // Get current step result if exists
  const currentResult = stepData ? getResult(stepData.item.id, stepData.position.stepIndex) : undefined;

  if (!stepData) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-foreground font-sans">Loading inspection data...</p>
      </div>
    );
  }

  const zones = getAllZones();
  
  // Calculate card transform based on swipe and state
  const rotation = swipeOffset.x * 0.08;
  let cardTransform = 'translate(0, 0) rotate(0deg) scale(1)';
  let cardOpacity = 1;
  
  if (cardState === 'swiping') {
    cardTransform = `translate(${swipeOffset.x}px, ${Math.min(swipeOffset.y, 0)}px) rotate(${rotation}deg)`;
  } else if (cardState === 'exiting') {
    const exitX = exitDirection === 'right' ? 500 : -500;
    const exitRotation = exitDirection === 'right' ? 30 : -30;
    cardTransform = `translate(${exitX}px, 0) rotate(${exitRotation}deg)`;
    cardOpacity = 0;
  } else if (cardState === 'entering') {
    cardTransform = 'translate(0, 0) rotate(0deg) scale(1)';
    cardOpacity = 1;
  }
  
  // Calculate overlay opacity based on swipe distance
  const passOpacity = Math.min(Math.max(swipeOffset.x / 150, 0), 0.9);
  const failOpacity = Math.min(Math.max(-swipeOffset.x / 150, 0), 0.9);

  return (
    <div className="min-h-[100dvh] bg-background flex flex-col select-none overflow-hidden">
      {/* Header */}
      <header className="flex-shrink-0 px-4 py-3 flex items-center justify-between pt-safe">
        <button 
          onClick={() => setShowDrawer(true)}
          className="w-10 h-10 flex items-center justify-center rounded-lg border border-border/50 text-muted-foreground hover:text-foreground transition-colors"
        >
          <Menu className="w-5 h-5" />
        </button>
        
        <div className="text-center">
          <p className="text-sm text-muted-foreground font-sans">
            {stepData.zone.shortName}
          </p>
        </div>

        <Link 
          href="/chat" 
          className="w-10 h-10 flex items-center justify-center rounded-lg border border-border/50 text-muted-foreground hover:text-foreground transition-colors"
        >
          <MessageCircle className="w-5 h-5" />
        </Link>
      </header>

      {/* Title Section */}
      <div className="flex-shrink-0 px-4 pb-3">
        {!stepData.isFirstStep && (
          <button
            onClick={handlePrevious}
            className="flex items-center gap-1 text-muted-foreground hover:text-foreground mb-2 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            <span className="text-sm font-sans">Previous</span>
          </button>
        )}
        
        <h1 className="text-[28px] font-bold text-foreground leading-tight tracking-tight font-sans">
          {stepData.item.title}
        </h1>
        <p className="text-sm text-muted-foreground mt-1 font-sans">
          Step {stepData.stepNumber} of {stepData.totalStepsInItem}
        </p>
      </div>

      

      {/* Main Content - Swipeable Card Area */}
      <main className="flex-1 px-4 py-2 overflow-hidden relative">
        {/* Pass/Fail Overlays behind the card */}
        <div 
          className="absolute inset-0 flex items-center justify-center pointer-events-none z-0 transition-opacity duration-150"
          style={{ opacity: passOpacity }}
        >
          <div className="text-center">
            <p className="text-5xl font-bold text-green-500 mb-3 font-sans">Pass</p>
            <Check className="w-20 h-20 text-green-500 mx-auto" strokeWidth={3} />
          </div>
        </div>
        
        <div 
          className="absolute inset-0 flex items-center justify-center pointer-events-none z-0 transition-opacity duration-150"
          style={{ opacity: failOpacity }}
        >
          <div className="text-center">
            <p className="text-5xl font-bold text-red-500 mb-3 font-sans">Fail</p>
            <X className="w-20 h-20 text-red-500 mx-auto" strokeWidth={3} />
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
          className="bg-card border border-border/50 rounded-2xl p-5 h-full flex flex-col cursor-grab active:cursor-grabbing touch-none relative z-10 shadow-xl max-w-lg mx-auto md:max-w-xl lg:max-w-2xl"
          style={{
            transform: cardTransform,
            opacity: cardOpacity,
            transition: cardState === 'swiping' ? 'none' : 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
          }}
        >
          {/* Location Badge */}
          <div className="flex items-center gap-2 bg-secondary/60 rounded-full px-3 py-2 mb-5 self-start">
            <MapPin className="w-4 h-4 text-muted-foreground flex-shrink-0" />
            <p className="text-xs text-muted-foreground font-sans">{stepData.item.location}</p>
          </div>

          {/* Main Instruction */}
          <h2 className="text-[26px] md:text-[32px] font-semibold text-foreground leading-tight mb-4 font-sans">
            {stepData.step.instruction}
          </h2>

          {/* Details */}
          {stepData.step.details && (
            <p className="text-base text-muted-foreground leading-relaxed mb-4 font-sans">
              {stepData.step.details}
            </p>
          )}

          {/* Warning Note */}
          {stepData.step.warningNote && (
            <div className="flex items-start gap-3 p-3 bg-warning/10 border border-warning/20 rounded-xl mb-4">
              <AlertTriangle className="w-5 h-5 text-warning mt-0.5 flex-shrink-0" />
              <p className="text-sm text-warning font-sans">{stepData.step.warningNote}</p>
            </div>
          )}

          {/* Spacer */}
          <div className="flex-1" />

          {/* Photo Grid (when in camera mode or photos exist) */}
          {(inputMode === 'camera' || photos.length > 0) && (
            <div className="mb-4">
              <div className="grid grid-cols-3 gap-2">
                {photos.map((photo, idx) => (
                  <div 
                    key={idx} 
                    className="aspect-square rounded-lg overflow-hidden relative cursor-pointer border border-border/50"
                    onClick={() => setSelectedPhoto(photo)}
                  >
                    <img src={photo} alt={`Photo ${idx + 1}`} className="w-full h-full object-cover" />
                  </div>
                ))}
                {inputMode === 'camera' && (
                  <button 
                    onClick={() => fileInputRef.current?.click()}
                    className="aspect-square rounded-lg border-2 border-dashed border-border/50 flex items-center justify-center text-muted-foreground hover:border-foreground hover:text-foreground transition-colors"
                  >
                    <Camera className="w-6 h-6" />
                  </button>
                )}
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                multiple
                onChange={handlePhotoCapture}
                className="hidden"
              />
            </div>
          )}

          {/* Current Result Badge */}
          {currentResult && (
            <div className={`inline-flex items-center gap-2 px-3 py-2 mb-4 text-sm rounded-xl self-start font-sans ${
              currentResult.rating === 'good' 
                ? 'bg-green-500/15 text-green-500 border border-green-500/30' 
                : currentResult.rating === 'concern'
                ? 'bg-yellow-500/15 text-yellow-500 border border-yellow-500/30'
                : 'bg-red-500/15 text-red-500 border border-red-500/30'
            }`}>
              {currentResult.rating === 'good' && <Check className="w-4 h-4" />}
              {currentResult.rating === 'concern' && <AlertTriangle className="w-4 h-4" />}
              {currentResult.rating === 'fail' && <X className="w-4 h-4" />}
              <span className="capitalize font-medium">{currentResult.rating}</span>
            </div>
          )}

          {/* Card Action Buttons */}
          <div className="flex items-center justify-center gap-3 mt-auto pt-4">
            <button 
              onClick={handleOpenCamera}
              className={`flex-1 h-12 max-w-[100px] flex items-center justify-center rounded-xl border transition-colors ${
                inputMode === 'camera' 
                  ? 'border-foreground bg-foreground text-background' 
                  : 'border-border/50 text-muted-foreground hover:text-foreground hover:border-border'
              }`}
            >
              <Camera className="w-5 h-5" />
            </button>
            <button 
              onClick={handleStartVoice}
              className={`flex-1 h-12 max-w-[100px] flex items-center justify-center rounded-xl border transition-colors ${
                isRecording 
                  ? 'border-red-500 bg-red-500/10 text-red-500 animate-pulse' 
                  : 'border-border/50 text-muted-foreground hover:text-foreground hover:border-border'
              }`}
            >
              <Mic className="w-5 h-5" />
            </button>
            <button 
              onClick={handleToggleFlashlight}
              className={`flex-1 h-12 max-w-[100px] flex items-center justify-center rounded-xl border transition-colors ${
                flashlightOn 
                  ? 'border-yellow-500 bg-yellow-500/10 text-yellow-500' 
                  : 'border-border/50 text-muted-foreground hover:text-foreground hover:border-border'
              }`}
            >
              <Flashlight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </main>

      {/* Expected Result */}
      {stepData.step.expectedResult && inputMode === 'none' && (
        <div className="flex-shrink-0 px-4 pb-2 max-w-lg mx-auto md:max-w-xl lg:max-w-2xl w-full">
          <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1 font-sans">Expected result</p>
          <p className="text-sm text-foreground font-sans">{stepData.step.expectedResult}</p>
        </div>
      )}

      {/* Bottom Action Area */}
      <div className="flex-shrink-0 px-4 pt-4 pb-safe max-w-lg mx-auto md:max-w-xl lg:max-w-2xl w-full" style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 24px)' }}>
        {inputMode === 'none' ? (
          <div className="flex items-center gap-3">
            {/* Fail Button */}
            <button
              onClick={handleFail}
              className="flex-1 h-14 flex items-center justify-center gap-2 rounded-xl border border-border/50 text-foreground hover:bg-secondary/50 font-medium transition-colors font-sans"
            >
              <X className="w-5 h-5" />
              <span>Fail</span>
            </button>

            {/* Help Button - Opens Chat */}
            <button
              onClick={handleOpenChat}
              className="w-14 h-14 flex items-center justify-center rounded-xl border border-border/50 text-muted-foreground hover:text-foreground hover:bg-secondary/50 transition-colors"
            >
              <HelpCircle className="w-5 h-5" />
            </button>

            {/* Pass Button */}
            <button
              onClick={handlePass}
              className="flex-1 h-14 flex items-center justify-center gap-2 rounded-xl border border-border/50 text-foreground hover:bg-secondary/50 font-medium transition-colors font-sans"
            >
              <Check className="w-5 h-5" />
              <span>Pass</span>
            </button>
          </div>
        ) : inputMode === 'camera' ? (
          <div className="flex gap-3">
            <button
              onClick={() => setInputMode('none')}
              className="flex-1 h-14 flex items-center justify-center rounded-xl border border-border/50 text-foreground hover:bg-secondary/50 font-medium transition-colors font-sans"
            >
              Done with Photos
            </button>
          </div>
        ) : inputMode === 'voice' ? (
          <div className="space-y-4">
            <div className="bg-card border border-border/50 rounded-2xl p-4">
              <div className="flex items-center gap-3 mb-3">
                <div className={`w-3 h-3 rounded-full ${isRecording ? 'bg-red-500 animate-pulse' : 'bg-muted'}`} />
                <p className="text-sm text-muted-foreground font-sans">
                  {isRecording ? 'Listening...' : 'Voice note recorded'}
                </p>
              </div>
              <textarea
                value={voiceNote}
                onChange={(e) => setVoiceNote(e.target.value)}
                placeholder="Transcription will appear here..."
                className="w-full min-h-[80px] bg-input border border-border/50 text-foreground placeholder:text-muted-foreground rounded-xl p-3 resize-none font-sans text-sm"
              />
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => {
                  setInputMode('none');
                  setIsRecording(false);
                  setVoiceNote('');
                }}
                className="flex-1 h-14 flex items-center justify-center rounded-xl border border-border/50 text-muted-foreground hover:text-foreground transition-colors font-sans"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setIsRecording(!isRecording);
                }}
                className={`flex-1 h-14 flex items-center justify-center gap-2 rounded-xl font-medium transition-colors font-sans ${
                  isRecording 
                    ? 'bg-red-500 text-white hover:bg-red-600' 
                    : 'bg-foreground text-background hover:bg-foreground/90'
                }`}
              >
                <Mic className="w-5 h-5" />
                {isRecording ? 'Stop' : 'Start Recording'}
              </button>
            </div>
          </div>
        ) : inputMode === 'fail' ? (
          <div className="space-y-4">
            <div className="bg-card border border-border/50 rounded-2xl p-4">
              <p className="text-sm font-medium mb-3 text-red-500 font-sans">
                What failed? Describe the issue:
              </p>
              <textarea
                value={explanation}
                onChange={(e) => setExplanation(e.target.value)}
                placeholder="Be specific about what you observed..."
                className="w-full min-h-[100px] bg-input border border-border/50 text-foreground placeholder:text-muted-foreground rounded-xl p-3 resize-none font-sans text-sm"
                autoFocus
              />
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setInputMode('none')}
                className="flex-1 h-14 flex items-center justify-center rounded-xl border border-border/50 text-muted-foreground hover:text-foreground transition-colors font-sans"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmitFail}
                className="flex-1 h-14 flex items-center justify-center gap-2 rounded-xl bg-red-500 text-white hover:bg-red-600 font-medium transition-colors font-sans"
              >
                <X className="w-5 h-5" />
                Save Failure
              </button>
            </div>
          </div>
        ) : null}
      </div>

      {/* Chat Bottom Sheet */}
      {inputMode === 'chat' && (
        <>
          {/* Backdrop */}
          <div 
            className="fixed inset-0 bg-black/60 z-40 transition-opacity"
            onClick={() => setInputMode('none')}
          />
          
          {/* Sheet */}
          <div className="fixed bottom-0 left-0 right-0 z-50 bg-background rounded-t-3xl animate-in slide-in-from-bottom duration-300">
            {/* Handle */}
            <div className="flex justify-center pt-3 pb-2">
              <div className="w-10 h-1 bg-border rounded-full" />
            </div>
            
            <div className="px-4 pb-safe" style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 24px)' }}>
              {/* Context Badge */}
              <div className="flex justify-center mb-4">
                <div className="bg-secondary rounded-full px-4 py-2">
                  <p className="text-sm text-foreground font-sans">
                    I have a question about the {stepData.item.title}
                  </p>
                </div>
              </div>
              
              <p className="text-muted-foreground mb-4 font-sans">What do you need help with?</p>
              
              {/* Input */}
              <div className="flex gap-2 items-end">
                <div className="flex-1 bg-card border border-border/50 rounded-xl p-3">
                  <textarea
                    value={chatMessage}
                    onChange={(e) => setChatMessage(e.target.value)}
                    placeholder="Type your question..."
                    className="w-full bg-transparent text-foreground placeholder:text-muted-foreground resize-none font-sans text-base min-h-[60px]"
                    rows={2}
                  />
                  <div className="flex items-center justify-between mt-2">
                    <button className="text-muted-foreground hover:text-foreground transition-colors">
                      <span className="text-xl">+</span>
                    </button>
                    <button 
                      className="w-10 h-10 flex items-center justify-center rounded-xl bg-foreground text-background hover:bg-foreground/90 transition-colors"
                      onClick={() => {
                        // TODO: Send message
                        setInputMode('none');
                        setChatMessage('');
                      }}
                    >
                      <ArrowUp className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Photo Viewer Modal */}
      {selectedPhoto && (
        <>
          <div 
            className="fixed inset-0 bg-black/90 z-50"
            onClick={() => setSelectedPhoto(null)}
          />
          <div className="fixed inset-4 z-50 flex flex-col">
            <div className="flex justify-end gap-2 mb-4">
              <button 
                className="w-10 h-10 flex items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors"
              >
                <Pencil className="w-5 h-5" />
              </button>
              <button 
                onClick={() => {
                  const idx = photos.indexOf(selectedPhoto);
                  if (idx !== -1) handleDeletePhoto(idx);
                }}
                className="w-10 h-10 flex items-center justify-center rounded-full bg-red-500/20 text-red-500 hover:bg-red-500/30 transition-colors"
              >
                <Trash2 className="w-5 h-5" />
              </button>
              <button 
                onClick={() => setSelectedPhoto(null)}
                className="w-10 h-10 flex items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 flex items-center justify-center">
              <img src={selectedPhoto} alt="Photo detail" className="max-w-full max-h-full object-contain rounded-xl" />
            </div>
          </div>
        </>
      )}

      {/* Progress Drawer - Slides from Right */}
      {showDrawer && (
        <>
          {/* Backdrop */}
          <div 
            className="fixed inset-0 bg-black/60 z-50 transition-opacity"
            onClick={() => setShowDrawer(false)}
          />
          
          {/* Drawer */}
          <div className="fixed top-0 right-0 bottom-0 w-full max-w-sm bg-background z-50 shadow-2xl animate-in slide-in-from-right duration-300 flex flex-col">
            {/* Drawer Header */}
            <div className="flex-shrink-0 px-4 py-4 border-b border-border flex items-center justify-between pt-safe">
              <h2 className="text-lg font-semibold text-foreground font-sans">Inspection Progress</h2>
              <button 
                onClick={() => setShowDrawer(false)}
                className="w-10 h-10 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Overall Progress */}
            <div className="flex-shrink-0 px-4 py-4 border-b border-border">
              {(() => {
                // Calculate overall progress
                let totalSteps = 0;
                let completedSteps = 0;
                let passedSteps = 0;
                let failedSteps = 0;
                
                zones.forEach(zone => {
                  zone.items.forEach(item => {
                    item.steps.forEach((_, stepIdx) => {
                      totalSteps++;
                      const result = getResult(item.id, stepIdx);
                      if (result) {
                        completedSteps++;
                        if (result.rating === 'good') passedSteps++;
                        if (result.rating === 'fail') failedSteps++;
                      }
                    });
                  });
                });
                
                const progressPercent = totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) : 0;
                
                return (
                  <>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-muted-foreground font-sans">Overall Progress</span>
                      <span className="text-sm font-medium text-foreground font-sans">{progressPercent}%</span>
                    </div>
                    <div className="h-2 bg-secondary rounded-full overflow-hidden mb-3">
                      <div 
                        className="h-full bg-foreground rounded-full transition-all duration-300"
                        style={{ width: `${progressPercent}%` }}
                      />
                    </div>
                    <div className="flex items-center gap-4 text-xs text-muted-foreground font-sans">
                      <span>{completedSteps} of {totalSteps} steps</span>
                      <span className="text-green-500">{passedSteps} passed</span>
                      <span className="text-red-500">{failedSteps} failed</span>
                    </div>
                  </>
                );
              })()}
            </div>

            {/* Zones and Steps List */}
            <div className="flex-1 overflow-y-auto">
              {zones.map((zone, zoneIdx) => (
                <div key={zone.id} className="border-b border-border">
                  {/* Zone Header */}
                  <div className="px-4 py-3 bg-secondary/30">
                    <p className="text-sm font-medium text-foreground font-sans">{zone.name}</p>
                  </div>
                  
                  {/* Items in Zone */}
                  {zone.items.map((item, itemIdx) => (
                    <div key={item.id} className="px-4 py-2">
                      {/* Item Title */}
                      <button
                        onClick={() => {
                          setPosition({ zoneIndex: zoneIdx, itemIndex: itemIdx, stepIndex: 0 });
                          setShowDrawer(false);
                        }}
                        className="w-full text-left py-1"
                      >
                        <p className="text-sm font-medium text-foreground font-sans mb-1">{item.title}</p>
                      </button>
                      
                      {/* Steps */}
                      <div className="ml-2 space-y-1">
                        {item.steps.map((step, stepIdx) => {
                          const result = getResult(item.id, stepIdx);
                          const isCurrentStep = zoneIdx === position.zoneIndex && 
                                               itemIdx === position.itemIndex && 
                                               stepIdx === position.stepIndex;
                          
                          return (
                            <button
                              key={stepIdx}
                              onClick={() => {
                                setPosition({ zoneIndex: zoneIdx, itemIndex: itemIdx, stepIndex: stepIdx });
                                setShowDrawer(false);
                              }}
                              className={`w-full flex items-center gap-2 py-1.5 px-2 rounded-lg text-left transition-colors ${
                                isCurrentStep ? 'bg-secondary' : 'hover:bg-secondary/50'
                              }`}
                            >
                              {/* Status Icon */}
                              <div className="w-5 h-5 flex items-center justify-center flex-shrink-0">
                                {result ? (
                                  result.rating === 'good' ? (
                                    <Check className="w-4 h-4 text-green-500" />
                                  ) : result.rating === 'fail' ? (
                                    <X className="w-4 h-4 text-red-500" />
                                  ) : (
                                    <AlertTriangle className="w-4 h-4 text-yellow-500" />
                                  )
                                ) : (
                                  <div className="w-2 h-2 rounded-full bg-border" />
                                )}
                              </div>
                              
                              {/* Step Text */}
                              <span className={`text-xs font-sans flex-1 ${
                                result 
                                  ? 'line-through text-muted-foreground' 
                                  : isCurrentStep 
                                    ? 'text-foreground font-medium' 
                                    : 'text-muted-foreground'
                              }`}>
                                {step.instruction.length > 40 
                                  ? step.instruction.substring(0, 40) + '...' 
                                  : step.instruction}
                              </span>
                              
                              {/* Current indicator */}
                              {isCurrentStep && (
                                <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </div>

            {/* Drawer Footer */}
            <div className="flex-shrink-0 px-4 py-4 border-t border-border pb-safe">
              <Link
                href="/chat/report"
                className="w-full h-12 flex items-center justify-center rounded-xl bg-foreground text-background hover:bg-foreground/90 font-medium transition-colors font-sans"
              >
                View Report
              </Link>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
