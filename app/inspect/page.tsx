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
  ChevronDown,
  ArrowRight,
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
import { inferStepType, stepRequiresRating, getImageSearchUrl } from '@/lib/inspection-data';
import Link from 'next/link';

type InputMode = 'none' | 'fail' | 'chat' | 'voice';

// Sound effects for confirmation
const playSound = (type: 'pass' | 'fail') => {
  if (typeof window !== 'undefined' && 'AudioContext' in window) {
    const audioCtx = new AudioContext();
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    if (type === 'pass') {
      // Pleasant ascending tone
      oscillator.frequency.setValueAtTime(523.25, audioCtx.currentTime); // C5
      oscillator.frequency.setValueAtTime(659.25, audioCtx.currentTime + 0.1); // E5
      oscillator.frequency.setValueAtTime(783.99, audioCtx.currentTime + 0.2); // G5
      gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.4);
      oscillator.start(audioCtx.currentTime);
      oscillator.stop(audioCtx.currentTime + 0.4);
    } else {
      // Descending tone for fail
      oscillator.frequency.setValueAtTime(392, audioCtx.currentTime); // G4
      oscillator.frequency.setValueAtTime(349.23, audioCtx.currentTime + 0.15); // F4
      gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);
      oscillator.start(audioCtx.currentTime);
      oscillator.stop(audioCtx.currentTime + 0.3);
    }
  }
};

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
  const [showSidebar, setShowSidebar] = useState(false);
  const [photos, setPhotos] = useState<string[]>([]);
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [voiceNote, setVoiceNote] = useState('');
  const [flashlightOn, setFlashlightOn] = useState(false);
  const [collapsedZones, setCollapsedZones] = useState<Set<string>>(new Set());
  
  // Card animation state
  const [cardState, setCardState] = useState<'idle' | 'swiping' | 'exiting' | 'entering'>('idle');
  const [exitDirection, setExitDirection] = useState<'left' | 'right' | null>(null);
  
  // Swipe state with resistance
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

  // Initialize collapsed zones - all collapsed except current zone
  useEffect(() => {
    const zones = getAllZones();
    const currentZoneId = zones[position.zoneIndex]?.id;
    const collapsed = new Set(zones.map(z => z.id).filter(id => id !== currentZoneId));
    setCollapsedZones(collapsed);
  }, []); // Only on mount

  // Expand current zone when position changes
  useEffect(() => {
    const zones = getAllZones();
    const currentZoneId = zones[position.zoneIndex]?.id;
    if (currentZoneId) {
      setCollapsedZones(prev => {
        const next = new Set(prev);
        next.delete(currentZoneId);
        return next;
      });
    }
  }, [position.zoneIndex]);

  const toggleZoneCollapse = useCallback((zoneId: string) => {
    setCollapsedZones(prev => {
      const next = new Set(prev);
      if (next.has(zoneId)) {
        next.delete(zoneId);
      } else {
        next.add(zoneId);
      }
      return next;
    });
  }, []);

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

  // Check if current step requires rating
  const requiresRating = stepData ? stepRequiresRating(stepData.step) : true;
  const stepType = stepData ? inferStepType(stepData.step) : 'inspect';

  const advanceToNextStep = useCallback((direction: 'left' | 'right', withSound?: 'pass' | 'fail') => {
    setExitDirection(direction);
    setCardState('exiting');
    
    if (withSound) {
      playSound(withSound);
    }
    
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
    }, 500); // Longer pause for confirmation
  }, [position]);

  const handlePass = useCallback(() => {
    if (!stepData) return;
    triggerHaptic('success');
    confirmRating(stepData.item.id, stepData.position.stepIndex, 'good');
    advanceToNextStep('right', 'pass');
  }, [stepData, confirmRating, advanceToNextStep]);

  const handleFail = useCallback(() => {
    triggerHaptic('error');
    setInputMode('fail');
  }, []);

  const handleNext = useCallback(() => {
    // For locate steps that don't require rating
    triggerHaptic('light');
    advanceToNextStep('right');
  }, [advanceToNextStep]);

  const handleOpenChat = useCallback(() => {
    triggerHaptic('medium');
    setInputMode('chat');
  }, []);

  const handleOpenCamera = useCallback(() => {
    triggerHaptic('light');
    // Immediately open camera
    fileInputRef.current?.click();
  }, []);

  const handleStartVoice = useCallback(() => {
    triggerHaptic('light');
    setInputMode('voice');
    setIsRecording(true);
    // Start speech recognition
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      
      recognition.onresult = (event: any) => {
        let transcript = '';
        for (let i = 0; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript;
        }
        setVoiceNote(transcript);
      };
      
      recognition.start();
      (window as any).currentRecognition = recognition;
    }
  }, []);

  const handleStopVoice = useCallback(() => {
    setIsRecording(false);
    if ((window as any).currentRecognition) {
      (window as any).currentRecognition.stop();
    }
  }, []);

  const handleToggleFlashlight = useCallback(async () => {
    triggerHaptic('light');
    try {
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
    advanceToNextStep('left', 'fail');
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

  // Swipe gesture handlers with resistance/stickiness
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
    
    const rawDeltaX = clientX - startPos.current.x;
    const rawDeltaY = clientY - startPos.current.y;
    
    // Apply resistance - card moves slower than finger (0.6 multiplier)
    const resistance = 0.6;
    const deltaX = rawDeltaX * resistance;
    const deltaY = rawDeltaY * resistance;
    
    setSwipeOffset({ x: deltaX, y: deltaY });
  }, [isDragging, inputMode]);

  const handleTouchEnd = useCallback(() => {
    if (!isDragging) return;
    setIsDragging(false);
    
    const rawDeltaX = currentPos.current.x - startPos.current.x;
    const rawDeltaY = currentPos.current.y - startPos.current.y;
    const absX = Math.abs(rawDeltaX);
    const absY = Math.abs(rawDeltaY);
    
    const swipeThreshold = 100;
    
    // Process swipe action
    if (absX > swipeThreshold && absX > absY) {
      if (rawDeltaX > 0) {
        // Swipe right = Pass (or Next for locate steps)
        if (requiresRating) {
          handlePass();
        } else {
          handleNext();
        }
        return;
      } else {
        // Swipe left = Fail (only for rating steps)
        if (requiresRating) {
          handleFail();
        }
      }
    } else if (absY > swipeThreshold && absY > absX) {
      if (rawDeltaY < 0) {
        // Swipe up = Chat
        handleOpenChat();
      } else {
        // Swipe down = Camera
        handleOpenCamera();
      }
    }
    
    // Reset swipe state with spring animation
    setSwipeOffset({ x: 0, y: 0 });
    setCardState('idle');
  }, [isDragging, requiresRating, handlePass, handleNext, handleFail, handleOpenChat, handleOpenCamera]);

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
  
  // Calculate card transform - rotation center well below card for subtle rotation
  const rotationFactor = 0.03; // Much more subtle rotation
  const rotation = swipeOffset.x * rotationFactor;
  let cardTransform = 'translate(0, 0) rotate(0deg) scale(1)';
  let cardOpacity = 1;
  
  if (cardState === 'swiping') {
    cardTransform = `translate(${swipeOffset.x}px, ${Math.min(swipeOffset.y * 0.3, 0)}px) rotate(${rotation}deg)`;
  } else if (cardState === 'exiting') {
    const exitX = exitDirection === 'right' ? 400 : -400;
    const exitRotation = exitDirection === 'right' ? 15 : -15;
    cardTransform = `translate(${exitX}px, -50px) rotate(${exitRotation}deg)`;
    cardOpacity = 0;
  } else if (cardState === 'entering') {
    cardTransform = 'translate(0, 0) rotate(0deg) scale(1)';
    cardOpacity = 1;
  }
  
  // Calculate overlay opacity based on swipe distance
  const passOpacity = Math.min(Math.max(swipeOffset.x / 100, 0), 0.9);
  const failOpacity = Math.min(Math.max(-swipeOffset.x / 100, 0), 0.9);

  // Calculate progress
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
    <div className="h-[100dvh] bg-background flex select-none overflow-hidden">
      {/* Left Sidebar - Always visible on desktop, drawer on mobile */}
      <aside className={`
        fixed lg:relative inset-y-0 left-0 z-50
        w-[300px] bg-card border-r border-border
        transform transition-transform duration-300 ease-out
        ${showSidebar ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        flex flex-col
      `}>
{/* Sidebar Header */}
            <div className="flex-shrink-0 px-4 py-4 border-b border-border" style={{ paddingTop: 'max(env(safe-area-inset-top), 16px)' }}>
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-foreground font-sans">Inspection Progress</h2>
            <button 
              onClick={() => setShowSidebar(false)}
              className="lg:hidden w-8 h-8 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Overall Progress */}
        <div className="flex-shrink-0 px-4 py-4 border-b border-border">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-muted-foreground font-sans">Overall Progress</span>
            <span className="text-sm font-semibold text-foreground font-sans">{progressPercent}%</span>
          </div>
          <div className="h-2 bg-secondary rounded-full overflow-hidden mb-3">
            <div 
              className="h-full bg-foreground rounded-full transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <div className="flex items-center gap-3 text-xs font-sans">
            <span className="text-muted-foreground">{completedSteps}/{totalSteps}</span>
            <span className="text-green-500">{passedSteps} passed</span>
            <span className="text-red-500">{failedSteps} failed</span>
          </div>
        </div>

{/* Zones and Steps List */}
            <div className="flex-1 overflow-y-auto native-scroll">
              {zones.map((zone, zoneIdx) => {
                const isCurrentZone = zoneIdx === position.zoneIndex;
                const isCollapsed = collapsedZones.has(zone.id);
                
                return (
                  <div key={zone.id} className="border-b border-border">
                    {/* Collapsible Zone Header */}
                    <button
                      onClick={() => toggleZoneCollapse(zone.id)}
                      className={`w-full px-4 py-2.5 flex items-center justify-between transition-colors ${
                        isCurrentZone ? 'bg-secondary/50' : 'bg-secondary/30 hover:bg-secondary/40'
                      }`}
                    >
                      <p className={`text-xs font-semibold uppercase tracking-wider font-sans ${
                        isCurrentZone ? 'text-foreground' : 'text-muted-foreground'
                      }`}>{zone.name}</p>
                      <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${
                        isCollapsed ? '-rotate-90' : ''
                      }`} />
                    </button>
                    
                    {/* Collapsible Content */}
                    {!isCollapsed && zone.items.map((item, itemIdx) => (
                      <div key={item.id} className="px-3 py-2">
                        <button
                          onClick={() => {
                            setPosition({ zoneIndex: zoneIdx, itemIndex: itemIdx, stepIndex: 0 });
                            setShowSidebar(false);
                          }}
                          className="w-full text-left"
                        >
                          <p className="text-sm font-medium text-foreground font-sans">{item.title}</p>
                        </button>
                        
                        <div className="mt-1 space-y-0.5">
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
                                  setShowSidebar(false);
                                }}
                                className={`w-full flex items-center gap-2 py-1.5 px-2 rounded text-left transition-colors ${
                                  isCurrentStep ? 'bg-secondary' : 'hover:bg-secondary/50'
                                }`}
                              >
                                <div className="w-4 h-4 flex items-center justify-center flex-shrink-0">
                                  {result ? (
                                    result.rating === 'good' ? (
                                      <Check className="w-3.5 h-3.5 text-green-500" />
                                    ) : result.rating === 'fail' ? (
                                      <X className="w-3.5 h-3.5 text-red-500" />
                                    ) : (
                                      <AlertTriangle className="w-3.5 h-3.5 text-yellow-500" />
                                    )
                                  ) : (
                                    <div className="w-1.5 h-1.5 rounded-full bg-muted-foreground/30" />
                                  )}
                                </div>
                                
                                <span className={`text-xs font-sans flex-1 leading-tight ${
                                  result 
                                    ? 'line-through text-muted-foreground/60' 
                                    : isCurrentStep 
                                      ? 'text-foreground font-medium' 
                                      : 'text-muted-foreground'
                                }`}>
                                  {step.instruction.length > 35 
                                    ? step.instruction.substring(0, 35) + '...' 
                                    : step.instruction}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>

        {/* Sidebar Footer */}
        <div className="flex-shrink-0 px-4 py-4 border-t border-border pb-safe">
          <Link
            href="/chat/report"
            className="w-full h-11 flex items-center justify-center rounded-xl bg-foreground text-background hover:bg-foreground/90 font-medium text-sm transition-colors font-sans"
          >
            View Report
          </Link>
        </div>
      </aside>

      {/* Sidebar Backdrop (mobile only) */}
      {showSidebar && (
        <div 
          className="fixed inset-0 bg-black/60 z-40 lg:hidden"
          onClick={() => setShowSidebar(false)}
        />
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="flex-shrink-0 px-4 py-3 flex items-center justify-between" style={{ paddingTop: 'max(env(safe-area-inset-top), 12px)' }}>
          <button 
            onClick={() => setShowSidebar(true)}
            className="lg:hidden w-10 h-10 flex items-center justify-center rounded-xl border border-border text-muted-foreground hover:text-foreground hover:bg-secondary/50 transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>
          
          <div className="text-center flex-1">
            <p className="text-sm text-muted-foreground font-sans">
              {stepData.zone.name}
            </p>
          </div>

          <Link 
            href="/chat" 
            className="w-10 h-10 flex items-center justify-center rounded-xl border border-border text-muted-foreground hover:text-foreground hover:bg-secondary/50 transition-colors"
          >
            <MessageCircle className="w-5 h-5" />
          </Link>
        </header>

        {/* Title Section */}
        <div className="flex-shrink-0 px-4 pb-2">
          {!stepData.isFirstStep && (
            <button
              onClick={handlePrevious}
              className="flex items-center gap-1 text-muted-foreground hover:text-foreground mb-1 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
              <span className="text-sm font-sans">Previous</span>
            </button>
          )}
          
          <h1 className="text-2xl md:text-3xl font-bold text-foreground leading-tight tracking-tight font-sans">
            {stepData.item.title}
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5 font-sans">
            Step {stepData.stepNumber} of {stepData.totalStepsInItem}
          </p>
        </div>

        {/* Main Content - Swipeable Card Area */}
        <main className="flex-1 px-4 py-2 overflow-hidden relative flex flex-col">
          {/* Pass/Fail Overlays behind the card */}
          <div 
            className="absolute inset-0 flex items-center justify-center pointer-events-none z-0 transition-opacity duration-100"
            style={{ opacity: passOpacity }}
          >
            <div className="text-center">
              <p className="text-6xl font-bold text-green-500 mb-4 font-sans">Pass</p>
              <Check className="w-24 h-24 text-green-500 mx-auto" strokeWidth={2.5} />
            </div>
          </div>
          
          <div 
            className="absolute inset-0 flex items-center justify-center pointer-events-none z-0 transition-opacity duration-100"
            style={{ opacity: failOpacity }}
          >
            <div className="text-center">
              <p className="text-6xl font-bold text-red-500 mb-4 font-sans">Fail</p>
              <X className="w-24 h-24 text-red-500 mx-auto" strokeWidth={2.5} />
            </div>
          </div>

          {/* Swipeable Card - grows to fill space */}
          <div
            ref={cardRef}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            onMouseDown={handleTouchStart}
            onMouseMove={isDragging ? handleTouchMove : undefined}
            onMouseUp={handleTouchEnd}
            onMouseLeave={isDragging ? handleTouchEnd : undefined}
            className="bg-card border border-border rounded-2xl p-5 flex-1 flex flex-col cursor-grab active:cursor-grabbing touch-none relative z-10 shadow-lg max-w-xl mx-auto w-full"
            style={{
              transform: cardTransform,
              opacity: cardOpacity,
              transformOrigin: 'center 150%', // Rotation center well below card
              transition: cardState === 'swiping' ? 'none' : 'all 0.5s cubic-bezier(0.34, 1.56, 0.64, 1)',
            }}
          >
            {/* Reference Image or Item Image */}
            {(stepData.step.referenceImageUrl || stepData.item.referenceImageUrl) ? (
              <div className="mb-4 rounded-xl overflow-hidden bg-secondary/30 aspect-video">
                <img 
                  src={stepData.step.referenceImageUrl || stepData.item.referenceImageUrl} 
                  alt={stepData.item.title}
                  className="w-full h-full object-cover"
                />
              </div>
            ) : inferStepType(stepData.step) === 'locate' ? (
              <a
                href={getImageSearchUrl(stepData.item, stepData.step)}
                target="_blank"
                rel="noopener noreferrer"
                className="mb-4 rounded-xl bg-secondary/30 aspect-video flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary/50 transition-colors"
              >
                <span className="text-sm font-sans underline">Search for reference image</span>
              </a>
            ) : null}

            {/* Location Badge */}
            <div className="flex items-center gap-2 bg-secondary rounded-full px-3 py-2 mb-4 self-start">
              <MapPin className="w-4 h-4 text-muted-foreground flex-shrink-0" />
              <p className="text-xs text-foreground font-sans">{stepData.item.location}</p>
            </div>

            {/* Main Instruction */}
            <h2 className="text-xl md:text-2xl lg:text-3xl font-semibold text-foreground leading-tight mb-3 font-sans">
              {stepData.step.instruction}
            </h2>

            {/* Details */}
            {stepData.step.details && (
              <p className="text-sm md:text-base text-muted-foreground leading-relaxed mb-3 font-sans">
                {stepData.step.details}
              </p>
            )}

            {/* Warning Note */}
            {stepData.step.warningNote && (
              <div className="flex items-start gap-3 p-3 bg-warning/10 border border-warning/20 rounded-xl mb-3">
                <AlertTriangle className="w-5 h-5 text-warning mt-0.5 flex-shrink-0" />
                <p className="text-sm text-warning font-sans">{stepData.step.warningNote}</p>
              </div>
            )}

            {/* Spacer */}
            <div className="flex-1 min-h-4" />

            {/* Photo Grid */}
            {photos.length > 0 && (
              <div className="mb-4">
                <div className="grid grid-cols-4 gap-2">
                  {photos.map((photo, idx) => (
                    <div 
                      key={idx} 
                      className="aspect-square rounded-lg overflow-hidden relative cursor-pointer border border-border"
                      onClick={() => setSelectedPhoto(photo)}
                    >
                      <img src={photo} alt={`Photo ${idx + 1}`} className="w-full h-full object-cover" />
                    </div>
                  ))}
                </div>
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

            {/* Card Action Buttons - grow horizontally */}
            <div className="flex items-center gap-2 mt-auto pt-3">
              <button 
                onClick={handleOpenCamera}
                className="flex-1 h-12 flex items-center justify-center rounded-xl border border-border text-muted-foreground hover:text-foreground hover:bg-secondary/50 transition-colors"
              >
                <Camera className="w-5 h-5" />
              </button>
              <button 
                onClick={handleStartVoice}
                className={`flex-1 h-12 flex items-center justify-center rounded-xl border transition-colors ${
                  isRecording 
                    ? 'border-red-500 bg-red-500/10 text-red-500 animate-pulse' 
                    : 'border-border text-muted-foreground hover:text-foreground hover:bg-secondary/50'
                }`}
              >
                <Mic className="w-5 h-5" />
              </button>
              <button 
                onClick={handleToggleFlashlight}
                className={`flex-1 h-12 flex items-center justify-center rounded-xl border transition-colors ${
                  flashlightOn 
                    ? 'border-yellow-500 bg-yellow-500/10 text-yellow-500' 
                    : 'border-border text-muted-foreground hover:text-foreground hover:bg-secondary/50'
                }`}
              >
                <Flashlight className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Hidden file input for camera */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            multiple
            onChange={handlePhotoCapture}
            className="hidden"
          />
        </main>

        {/* Expected Result */}
        {stepData.step.expectedResult && inputMode === 'none' && (
          <div className="flex-shrink-0 px-4 pb-2 max-w-xl mx-auto w-full">
            <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1 font-sans">Expected result</p>
            <p className="text-sm text-foreground font-sans">{stepData.step.expectedResult}</p>
          </div>
        )}

        {/* Bottom Action Area */}
        <div className="flex-shrink-0 px-4 pt-3 max-w-xl mx-auto w-full" style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 20px)' }}>
          {inputMode === 'none' ? (
            requiresRating ? (
              // Pass/Fail buttons for inspection steps
              <div className="flex items-center gap-3">
                <button
                  onClick={handleFail}
                  className="flex-1 h-14 flex items-center justify-center gap-2 rounded-xl border border-border text-foreground hover:bg-secondary/50 font-medium transition-colors font-sans"
                >
                  <X className="w-5 h-5" />
                  <span>Fail</span>
                </button>

                <button
                  onClick={handleOpenChat}
                  className="w-14 h-14 flex items-center justify-center rounded-xl border border-border text-muted-foreground hover:text-foreground hover:bg-secondary/50 transition-colors"
                >
                  <HelpCircle className="w-5 h-5" />
                </button>

                <button
                  onClick={handlePass}
                  className="flex-1 h-14 flex items-center justify-center gap-2 rounded-xl border border-border text-foreground hover:bg-secondary/50 font-medium transition-colors font-sans"
                >
                  <Check className="w-5 h-5" />
                  <span>Pass</span>
                </button>
              </div>
            ) : (
              // Next button for locate/guidance steps
              <div className="flex items-center gap-3">
                <button
                  onClick={handleOpenChat}
                  className="w-14 h-14 flex items-center justify-center rounded-xl border border-border text-muted-foreground hover:text-foreground hover:bg-secondary/50 transition-colors"
                >
                  <HelpCircle className="w-5 h-5" />
                </button>

                <button
                  onClick={handleNext}
                  className="flex-1 h-14 flex items-center justify-center gap-2 rounded-xl border border-border text-foreground hover:bg-secondary/50 font-medium transition-colors font-sans"
                >
                  <span>Next</span>
                  <ArrowRight className="w-5 h-5" />
                </button>
              </div>
            )
          ) : inputMode === 'voice' ? (
            <div className="space-y-3">
              <div className="bg-card border border-border rounded-2xl p-4">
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
                  className="w-full min-h-[60px] bg-input border border-border text-foreground placeholder:text-muted-foreground rounded-xl p-3 resize-none font-sans text-sm"
                />
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => {
                    handleStopVoice();
                    setInputMode('none');
                    setVoiceNote('');
                  }}
                  className="flex-1 h-14 flex items-center justify-center rounded-xl border border-border text-muted-foreground hover:text-foreground transition-colors font-sans"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    if (isRecording) {
                      handleStopVoice();
                    } else {
                      handleStartVoice();
                    }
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
            <div className="space-y-3">
              <div className="bg-card border border-border rounded-2xl p-4">
                <p className="text-sm font-medium mb-2 text-red-500 font-sans">
                  What failed? Describe the issue:
                </p>
                <textarea
                  value={explanation}
                  onChange={(e) => setExplanation(e.target.value)}
                  placeholder="Be specific about what you observed..."
                  className="w-full min-h-[80px] bg-input border border-border text-foreground placeholder:text-muted-foreground rounded-xl p-3 resize-none font-sans text-sm"
                  autoFocus
                />
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => setInputMode('none')}
                  className="flex-1 h-14 flex items-center justify-center rounded-xl border border-border text-muted-foreground hover:text-foreground transition-colors font-sans"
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
      </div>

      {/* Chat Bottom Sheet - 70% height */}
      {inputMode === 'chat' && (
        <>
          <div 
            className="fixed inset-0 bg-black/60 z-40 transition-opacity"
            onClick={() => setInputMode('none')}
          />
          
          <div 
            className="fixed bottom-0 left-0 right-0 z-50 bg-card border-t border-border rounded-t-3xl animate-in slide-in-from-bottom duration-300 flex flex-col"
            style={{ height: '70vh' }}
          >
            <div className="flex justify-center pt-3 pb-2">
              <div className="w-10 h-1 bg-muted-foreground/30 rounded-full" />
            </div>
            
            <div className="px-4 flex-shrink-0">
              <div className="flex justify-center mb-4">
                <div className="bg-secondary rounded-full px-4 py-2">
                  <p className="text-sm text-foreground font-sans">
                    I have a question about the {stepData.item.title}
                  </p>
                </div>
              </div>
              
              <p className="text-muted-foreground mb-4 font-sans">What do you need help with?</p>
            </div>
            
            {/* Chat messages area */}
            <div className="flex-1 px-4 overflow-y-auto native-scroll">
              {/* Chat messages would go here */}
            </div>
            
            {/* Input */}
            <div className="px-4 pb-safe flex-shrink-0" style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 16px)' }}>
              <div className="flex gap-2 items-end">
                <div className="flex-1 bg-secondary border border-border rounded-xl p-3">
                  <textarea
                    value={chatMessage}
                    onChange={(e) => setChatMessage(e.target.value)}
                    placeholder="Type your question..."
                    className="w-full bg-transparent text-foreground placeholder:text-muted-foreground resize-none font-sans text-base min-h-[40px]"
                    rows={1}
                  />
                  <div className="flex items-center justify-between mt-2">
                    <button className="text-muted-foreground hover:text-foreground transition-colors">
                      <span className="text-xl">+</span>
                    </button>
                    <button 
                      className="w-10 h-10 flex items-center justify-center rounded-xl bg-foreground text-background hover:bg-foreground/90 transition-colors"
                      onClick={() => {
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
    </div>
  );
}
