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
  Home,
  Moon,
  Sun,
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
import { useChatInspectionStore } from '@/lib/chat-inspection-store';
import { inferStepType, stepRequiresRating } from '@/lib/inspection-data';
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
      oscillator.frequency.setValueAtTime(523.25, audioCtx.currentTime);
      oscillator.frequency.setValueAtTime(659.25, audioCtx.currentTime + 0.1);
      oscillator.frequency.setValueAtTime(783.99, audioCtx.currentTime + 0.2);
      gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.4);
      oscillator.start(audioCtx.currentTime);
      oscillator.stop(audioCtx.currentTime + 0.4);
    } else {
      oscillator.frequency.setValueAtTime(392, audioCtx.currentTime);
      oscillator.frequency.setValueAtTime(349.23, audioCtx.currentTime + 0.15);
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
  const [severity, setSeverity] = useState(2); // 1=minor, 2=moderate, 3=major, 4=critical
  const [chatMessage, setChatMessage] = useState('');
  const [showSidebar, setShowSidebar] = useState(false);
  const [photos, setPhotos] = useState<string[]>([]);
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [voiceNote, setVoiceNote] = useState('');
  const [flashlightOn, setFlashlightOn] = useState(false);
  const [collapsedZones, setCollapsedZones] = useState<Set<string>>(new Set());
  const [sidebarWidth, setSidebarWidth] = useState(320);
  const [isResizing, setIsResizing] = useState(false);
  const [sidebarDragStart, setSidebarDragStart] = useState(0);
  const [sidebarDragOffset, setSidebarDragOffset] = useState(0);
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');
  const [chatDragY, setChatDragY] = useState(0);
  const [chatDragStart, setChatDragStart] = useState(0);
  const [isDraggingChat, setIsDraggingChat] = useState(false);
  const chatInputRef = useRef<HTMLTextAreaElement>(null);
  
  // Photo viewer state
  const [photoViewerState, setPhotoViewerState] = useState<'closed' | 'opening' | 'open' | 'closing'>('closed');
  const [photoDragY, setPhotoDragY] = useState(0);
  const [photoDragStart, setPhotoDragStart] = useState(0);
  const [isDraggingPhoto, setIsDraggingPhoto] = useState(false);
  const photoThumbRects = useRef<Map<string, DOMRect>>(new Map());
  
  // Card animation state
  const [cardState, setCardState] = useState<'idle' | 'swiping' | 'exiting' | 'entering'>('idle');
  const [exitDirection, setExitDirection] = useState<'left' | 'right' | null>(null);
  const [confirmationColor, setConfirmationColor] = useState<'green' | 'red' | null>(null);
  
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

  // Initialize theme from localStorage or system preference
  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') as 'light' | 'dark' | null;
    if (savedTheme) {
      setTheme(savedTheme);
      document.documentElement.classList.toggle('dark', savedTheme === 'dark');
    } else {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      setTheme(prefersDark ? 'dark' : 'light');
      document.documentElement.classList.toggle('dark', prefersDark);
    }
  }, []);

  // Scroll input into view when keyboard opens on mobile
  useEffect(() => {
    if (inputMode === 'chat' && chatInputRef.current) {
      const timer = setTimeout(() => {
        chatInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [inputMode]);

  // Initialize collapsed zones - all collapsed except current
  useEffect(() => {
    const zones = getAllZones();
    const currentZoneId = zones[position.zoneIndex]?.id;
    const collapsed = new Set(zones.map(z => z.id).filter(id => id !== currentZoneId));
    setCollapsedZones(collapsed);
  }, []);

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

  const toggleTheme = useCallback(() => {
    const newTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
    localStorage.setItem('theme', newTheme);
    document.documentElement.classList.toggle('dark', newTheme === 'dark');
    
    // Haptic feedback
    if ('vibrate' in navigator) {
      navigator.vibrate(10);
    }
  }, [theme]);

  // Sidebar resize handlers
  const handleResizeStart = useCallback(() => {
    setIsResizing(true);
  }, []);

  const handleResizeMove = useCallback((e: MouseEvent) => {
    if (isResizing) {
      const newWidth = Math.min(Math.max(e.clientX, 240), 600);
      setSidebarWidth(newWidth);
    }
  }, [isResizing]);

  const handleResizeEnd = useCallback(() => {
    setIsResizing(false);
  }, []);

  useEffect(() => {
    if (isResizing) {
      window.addEventListener('mousemove', handleResizeMove);
      window.addEventListener('mouseup', handleResizeEnd);
      return () => {
        window.removeEventListener('mousemove', handleResizeMove);
        window.removeEventListener('mouseup', handleResizeEnd);
      };
    }
  }, [isResizing, handleResizeMove, handleResizeEnd]);

  // Swipe to dismiss sidebar (mobile)
  const handleSidebarTouchStart = useCallback((e: React.TouchEvent) => {
    setSidebarDragStart(e.touches[0].clientX);
  }, []);

  const handleSidebarTouchMove = useCallback((e: React.TouchEvent) => {
    const currentX = e.touches[0].clientX;
    const offset = currentX - sidebarDragStart;
    if (offset < 0) { // Only allow swiping left (dismissing)
      setSidebarDragOffset(offset);
    }
  }, [sidebarDragStart]);

  const handleSidebarTouchEnd = useCallback(() => {
    if (sidebarDragOffset < -80) {
      setShowSidebar(false);
    }
    setSidebarDragOffset(0);
  }, [sidebarDragOffset]);

  useEffect(() => {
    if (!sessionId) startSession();
  }, [sessionId, startSession]);

  useEffect(() => {
    localStorage.setItem('inspection-position', positionToString(position));
  }, [position]);

  useEffect(() => {
    const saved = localStorage.getItem('inspection-position');
    if (saved) {
      const restored = stringToPosition(saved);
      if (restored) setPosition(restored);
    }
  }, []);

  const requiresRating = stepData ? stepRequiresRating(stepData.step) : true;
  const stepType = stepData ? inferStepType(stepData.step) : 'inspect';

  const advanceToNextStep = useCallback((direction: 'left' | 'right', resultType?: 'pass' | 'fail') => {
    // Set confirmation color for full-screen flash
    if (resultType) {
      setConfirmationColor(resultType === 'pass' ? 'green' : 'red');
      playSound(resultType);
    }
    
    setExitDirection(direction);
    setCardState('exiting');
    
    setTimeout(() => {
      // Clear confirmation color
      setConfirmationColor(null);
      
      const next = getNextPosition(position);
      if (next) setPosition(next);
      
      setCardState('entering');
      setExitDirection(null);
      
      setTimeout(() => setCardState('idle'), 300);
    }, 600);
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
    setSwipeOffset({ x: 0, y: 0 });
    setSeverity(2); // Reset to moderate
  }, []);

  const handleNext = useCallback(() => {
    triggerHaptic('light');
    advanceToNextStep('right');
  }, [advanceToNextStep]);

  const handleOpenChat = useCallback(() => {
    triggerHaptic('medium');
    setInputMode('chat');
    setChatDragY(0);
    setSwipeOffset({ x: 0, y: 0 });
  }, []);

  const handleCloseChat = useCallback(() => {
    setInputMode('none');
    setChatMessage('');
    setChatDragY(0);
    setSwipeOffset({ x: 0, y: 0 });
  }, []);

  const handleChatTouchStart = useCallback((e: React.TouchEvent) => {
    setChatDragStart(e.touches[0].clientY);
    setIsDraggingChat(true);
  }, []);

  const handleChatTouchMove = useCallback((e: React.TouchEvent) => {
    if (!isDraggingChat) return;
    const currentY = e.touches[0].clientY;
    const delta = currentY - chatDragStart;
    if (delta > 0) { // Only allow dragging down
      setChatDragY(delta);
    }
  }, [isDraggingChat, chatDragStart]);

  const handleChatTouchEnd = useCallback(() => {
    setIsDraggingChat(false);
    if (chatDragY > 150) {
      handleCloseChat();
    } else {
      setChatDragY(0);
    }
  }, [chatDragY, handleCloseChat]);

  const handleOpenCamera = useCallback(() => {
    triggerHaptic('light');
    setSwipeOffset({ x: 0, y: 0 });
    fileInputRef.current?.click();
  }, []);

  const handleStartVoice = useCallback(() => {
    triggerHaptic('light');
    setInputMode('voice');
    setIsRecording(true);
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
        }
      }
    } catch {}
  }, [flashlightOn]);

  const handleSubmitFail = useCallback(() => {
    if (!stepData) return;
    confirmRating(stepData.item.id, stepData.position.stepIndex, 'fail', explanation);
    setConfirmationColor('red');
    playSound('fail');
    
    setTimeout(() => {
      setConfirmationColor(null);
      advanceToNextStep('left');
      setInputMode('none');
      setExplanation('');
    }, 600);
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
    setPhotoViewerState('closed');
  }, []);

  const handleOpenPhoto = useCallback((photo: string, e: React.MouseEvent | React.TouchEvent) => {
    // Capture thumbnail position for zoom animation
    const target = (e.currentTarget as HTMLElement);
    const rect = target.getBoundingClientRect();
    photoThumbRects.current.set(photo, rect);
    
    setSelectedPhoto(photo);
    setPhotoViewerState('opening');
    setPhotoDragY(0);
    
    // Transition to open after a frame
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setPhotoViewerState('open');
      });
    });
  }, []);

  const handleClosePhoto = useCallback(() => {
    setPhotoViewerState('closing');
    setTimeout(() => {
      setSelectedPhoto(null);
      setPhotoViewerState('closed');
      setPhotoDragY(0);
    }, 300);
  }, []);

  // Photo viewer swipe to dismiss
  const handlePhotoTouchStart = useCallback((e: React.TouchEvent) => {
    setPhotoDragStart(e.touches[0].clientY);
    setIsDraggingPhoto(true);
  }, []);

  const handlePhotoTouchMove = useCallback((e: React.TouchEvent) => {
    if (!isDraggingPhoto) return;
    const currentY = e.touches[0].clientY;
    const delta = currentY - photoDragStart;
    setPhotoDragY(delta);
  }, [isDraggingPhoto, photoDragStart]);

  const handlePhotoTouchEnd = useCallback(() => {
    setIsDraggingPhoto(false);
    if (Math.abs(photoDragY) > 120) {
      handleClosePhoto();
    } else {
      setPhotoDragY(0);
    }
  }, [photoDragY, handleClosePhoto]);

  // Swipe handlers - only trigger on release
  const handleTouchStart = useCallback((e: React.TouchEvent | React.MouseEvent) => {
    if (inputMode !== 'none' || cardState !== 'idle' || selectedPhoto || showSidebar) return;
    
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    
    startPos.current = { x: clientX, y: clientY };
    currentPos.current = { x: clientX, y: clientY };
    dragDirection.current = 'none'; // Reset direction lock
    setIsDragging(true);
  }, [inputMode, cardState]);

  // Track locked direction after dead zone
  const dragDirection = useRef<'none' | 'horizontal' | 'vertical'>('none');

  const handleTouchMove = useCallback((e: React.TouchEvent | React.MouseEvent) => {
    if (!isDragging || inputMode !== 'none' || selectedPhoto || showSidebar) return;
    
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    
    currentPos.current = { x: clientX, y: clientY };
    
    const rawDeltaX = clientX - startPos.current.x;
    const rawDeltaY = clientY - startPos.current.y;
    const absX = Math.abs(rawDeltaX);
    const absY = Math.abs(rawDeltaY);
    
    // Dead zone - 40px before we lock direction
    const deadZone = 40;
    
    // Lock direction after leaving dead zone
    if (dragDirection.current === 'none') {
      if (absX > deadZone || absY > deadZone) {
        dragDirection.current = absX > absY ? 'horizontal' : 'vertical';
      }
    }
    
    const resistance = 0.6;
    let deltaX = 0;
    let deltaY = 0;
    
    if (dragDirection.current === 'horizontal') {
      deltaX = rawDeltaX * resistance;
      deltaY = 0;
    } else if (dragDirection.current === 'vertical') {
      deltaX = 0;
      deltaY = rawDeltaY * resistance;
    }
    
    setSwipeOffset({ x: deltaX, y: deltaY });
  }, [isDragging, inputMode]);

  const handleTouchEnd = useCallback(() => {
    if (!isDragging) return;
    setIsDragging(false);
    
    const rawDeltaX = currentPos.current.x - startPos.current.x;
    const rawDeltaY = currentPos.current.y - startPos.current.y;
    const absX = Math.abs(rawDeltaX);
    const absY = Math.abs(rawDeltaY);
    
    // Increased threshold for bigger flick/long drag
    const swipeThreshold = 200;
    
    // Only process on release, not during drag
    if (absX > swipeThreshold && absX > absY) {
      if (rawDeltaX > 0) {
        if (requiresRating) handlePass();
        else handleNext();
        return;
      } else {
        if (requiresRating) handleFail();
        return;
      }
    } else if (absY > swipeThreshold && absY > absX) {
      if (rawDeltaY < 0) {
        // Swipe up - open chat
        handleOpenChat();
        return;
      } else {
        // Swipe down - open camera
        handleOpenCamera();
        return;
      }
    }
    
    // Reset if threshold not met
    setSwipeOffset({ x: 0, y: 0 });
  }, [isDragging, requiresRating, handlePass, handleNext, handleFail, handleOpenChat, handleOpenCamera]);

  const currentResult = stepData ? getResult(stepData.item.id, stepData.position.stepIndex) : undefined;

  if (!stepData) {
    return (
      <div className="h-[100dvh] bg-background flex items-center justify-center">
        <p className="text-foreground text-base">Loading...</p>
      </div>
    );
  }

  const zones = getAllZones();
  
  // Card transform
  const rotationFactor = 0.02;
  const rotation = swipeOffset.x * rotationFactor;
  let cardTransform = 'translate(0, 0) rotate(0deg)';
  let cardOpacity = 1;
  
  if (isDragging) {
    // Full vertical movement, slight horizontal rotation only for horizontal drags
    const verticalOnly = Math.abs(swipeOffset.y) > Math.abs(swipeOffset.x);
    const appliedRotation = verticalOnly ? 0 : rotation;
    cardTransform = `translate(${swipeOffset.x}px, ${swipeOffset.y}px) rotate(${appliedRotation}deg)`;
  } else if (cardState === 'exiting') {
    const exitX = exitDirection === 'right' ? 500 : -500;
    const exitRotation = exitDirection === 'right' ? 20 : -20;
    cardTransform = `translate(${exitX}px, -100px) rotate(${exitRotation}deg)`;
    cardOpacity = 0;
  } else if (cardState === 'entering') {
    cardTransform = 'translate(0, 0) scale(0.8)';
    cardOpacity = 0;
  }
  
  // Overlay opacity and scale based on swipe
  const horizontalProgress = Math.abs(swipeOffset.x) / 200; // 0 to 1+
  const passOpacity = Math.min(Math.max(swipeOffset.x / 100, 0), 1);
  const failOpacity = Math.min(Math.max(-swipeOffset.x / 100, 0), 1);
  
  // Scale grows from 0.5 to 1.2 as you drag, pops to 1.3 when locked
  const isPassLocked = swipeOffset.x > 200;
  const isFailLocked = swipeOffset.x < -200;
  const passScale = isPassLocked ? 1.3 : 0.5 + (horizontalProgress * 0.7);
  const failScale = isFailLocked ? 1.3 : 0.5 + (horizontalProgress * 0.7);
  
  // Card fades out as you drag horizontally
  const cardFadeFromDrag = 1 - Math.min(0.6, horizontalProgress * 0.6);
  
  // Vertical drag effects
  const verticalProgress = Math.abs(swipeOffset.y) / 200;
  const isDraggingUp = swipeOffset.y < -30 && Math.abs(swipeOffset.y) > Math.abs(swipeOffset.x);
  const isDraggingDown = swipeOffset.y > 30 && Math.abs(swipeOffset.y) > Math.abs(swipeOffset.x);
  
  // Fade buttons when dragging vertically
  const buttonOpacity = isDraggingUp || isDraggingDown ? Math.max(0, 1 - verticalProgress) : 1;
  
  // Show help/camera icons when dragging
  const helpIconOpacity = isDraggingUp ? Math.min(1, verticalProgress * 2) : 0;
  const cameraIconOpacity = isDraggingDown ? Math.min(1, verticalProgress * 2) : 0;
  const helpIconScale = isDraggingUp ? (swipeOffset.y < -200 ? 1.3 : 0.5 + (verticalProgress * 0.7)) : 0.5;
  const cameraIconScale = isDraggingDown ? (swipeOffset.y > 200 ? 1.3 : 0.5 + (verticalProgress * 0.7)) : 0.5;

  // Progress calculation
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
    <div className="h-[100dvh] bg-background flex select-none overflow-hidden relative">
      {/* Full-screen confirmation flash */}
      {confirmationColor && (
        <div 
          className={`fixed inset-0 z-[100] pointer-events-none transition-opacity duration-300 ${
            confirmationColor === 'green' ? 'bg-green-500/30' : 'bg-red-500/30'
          }`}
        />
      )}

      {/* Left Sidebar */}
      <aside 
        className={`
          fixed lg:relative inset-y-0 left-0 z-[55]
          bg-card border-r border-border
          transform transition-transform duration-300 ease-out
          ${showSidebar ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
          flex flex-col h-full
        `}
        style={{ 
          width: typeof window !== 'undefined' && window.innerWidth < 1024 ? '80vw' : `${sidebarWidth}px`,
          transform: showSidebar && sidebarDragOffset < 0 ? `translateX(${sidebarDragOffset}px)` : undefined,
          transition: sidebarDragOffset === 0 ? undefined : 'none',
        }}
        onTouchStart={handleSidebarTouchStart}
        onTouchMove={handleSidebarTouchMove}
        onTouchEnd={handleSidebarTouchEnd}
      >
        {/* Sidebar Header */}
        <div className="flex-shrink-0 px-4 py-4 border-b border-border" style={{ paddingTop: 'max(env(safe-area-inset-top), 16px)' }}>
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-foreground">Inspection progress</h2>
            <div className="flex items-center gap-2">
              <button 
                onClick={toggleTheme}
                className="w-8 h-8 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground transition-colors"
                aria-label="Toggle theme"
              >
                {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </button>
              <button 
                onClick={() => setShowSidebar(false)}
                className="lg:hidden w-8 h-8 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Progress */}
        <div className="flex-shrink-0 px-4 py-4 border-b border-border">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-muted-foreground">Overall</span>
            <span className="text-sm font-semibold text-foreground">{progressPercent}%</span>
          </div>
          <div className="h-1.5 bg-secondary rounded-full overflow-hidden mb-2">
            <div 
              className="h-full bg-foreground rounded-full transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <div className="flex items-center gap-3 text-sm">
            <span className="text-muted-foreground">{completedSteps}/{totalSteps}</span>
            <span className="text-green-500">{passedSteps} passed</span>
            <span className="text-red-500">{failedSteps} failed</span>
          </div>
        </div>

        {/* Zones List - scrollable with hidden scrollbar */}
        <div className="flex-1 overflow-y-auto" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
          <style jsx>{`div::-webkit-scrollbar { display: none; }`}</style>
          {zones.map((zone, zoneIdx) => {
            const isZoneCollapsed = collapsedZones.has(zone.id);
            
            return (
              <div key={zone.id} className="border-b border-border">
                {/* Zone Header */}
                <button
                  onClick={() => toggleZoneCollapse(zone.id)}
                  className="w-full px-4 py-3 flex items-center gap-2 transition-colors hover:bg-secondary/30"
                >
                  <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform flex-shrink-0 ${
                    isZoneCollapsed ? '-rotate-90' : ''
                  }`} />
                  <span className="text-sm font-medium text-foreground min-w-0 truncate">
                    {zone.name.toLowerCase()}
                  </span>
                </button>
                
                {/* All Steps from all items in this zone - flat structure */}
                {!isZoneCollapsed && zone.items.map((item, itemIdx) => (
                  zone.steps ? zone.steps.map((step, stepIdx) => {
                    const result = getResult(item.id, stepIdx);
                    const isCurrentStep = zoneIdx === position.zoneIndex && 
                                         itemIdx === position.itemIndex && 
                                         stepIdx === position.stepIndex;
                    
                    return (
                      <button
                        key={`${item.id}-${stepIdx}`}
                        onClick={() => {
                          setPosition({ zoneIndex: zoneIdx, itemIndex: itemIdx, stepIndex: stepIdx });
                          setShowSidebar(false);
                        }}
                        className={`w-full flex items-center gap-2 px-4 py-2 text-left transition-colors border-b border-border/50 last:border-b-0 ${
                          isCurrentStep ? 'bg-secondary/30' : 'hover:bg-secondary/20'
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
                        <span className={`text-sm leading-tight min-w-0 ${
                          result 
                            ? 'line-through text-muted-foreground/60' 
                            : isCurrentStep 
                              ? 'text-foreground font-medium' 
                              : 'text-muted-foreground'
                        }`}>
                          {step.instruction}
                        </span>
                      </button>
                    );
                  }) : 
                  // Fallback: show item.steps if zone.steps doesn't exist
                  item.steps.map((step, stepIdx) => {
                    const result = getResult(item.id, stepIdx);
                    const isCurrentStep = zoneIdx === position.zoneIndex && 
                                         itemIdx === position.itemIndex && 
                                         stepIdx === position.stepIndex;
                    
                    return (
                      <button
                        key={`${item.id}-${stepIdx}`}
                        onClick={() => {
                          setPosition({ zoneIndex: zoneIdx, itemIndex: itemIdx, stepIndex: stepIdx });
                          setShowSidebar(false);
                        }}
                        className={`w-full flex items-center gap-2 px-4 py-2 text-left transition-colors border-b border-border/50 last:border-b-0 ${
                          isCurrentStep ? 'bg-secondary/30' : 'hover:bg-secondary/20'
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
                        <span className={`text-sm leading-tight min-w-0 ${
                          result 
                            ? 'line-through text-muted-foreground/60' 
                            : isCurrentStep 
                              ? 'text-foreground font-medium' 
                              : 'text-muted-foreground'
                        }`}>
                          {step.instruction}
                        </span>
                      </button>
                    );
                  })
                ))}
              </div>
            );
          })}
        </div>

        {/* Sidebar Footer */}
        <div className="flex-shrink-0 px-4 py-4 border-t border-border" style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 16px)' }}>
          <div className="flex gap-2">
            <Link
              href="/"
              className="flex-1 h-11 flex items-center justify-center gap-2 rounded-xl border border-border text-foreground hover:bg-secondary/50 text-sm transition-colors"
            >
              <Home className="w-4 h-4" />
              <span>Home</span>
            </Link>
            <Link
              href="/chat/report"
              className="flex-1 h-11 flex items-center justify-center rounded-xl bg-foreground text-background hover:bg-foreground/90 text-sm transition-colors"
            >
              Report
            </Link>
          </div>
        </div>

        {/* Resize Handle (desktop only) */}
        <div 
          className="hidden lg:block absolute top-0 right-0 bottom-0 w-1 cursor-col-resize hover:bg-foreground/20 active:bg-foreground/30 transition-colors"
          onMouseDown={handleResizeStart}
        />
      </aside>

      {/* Sidebar Backdrop */}
      {showSidebar && (
        <div 
          className="fixed inset-0 bg-black/60 z-40 lg:hidden"
          onClick={() => setShowSidebar(false)}
        />
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 h-full">
        {/* Header */}
        <header className="flex-shrink-0 px-4 py-3 flex items-center justify-between" style={{ paddingTop: 'max(env(safe-area-inset-top), 16px)' }}>
          <button 
            onClick={() => setShowSidebar(true)}
            className="lg:hidden w-10 h-10 flex items-center justify-center rounded-xl text-white hover:bg-secondary/50 transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>
          
          <div className="text-center flex-1">
            <p className="text-sm text-muted-foreground">
              {stepData.zone.name.toLowerCase()}
            </p>
          </div>

          <Link 
            href="/chat" 
            className="w-10 h-10 flex items-center justify-center rounded-xl border border-border text-muted-foreground hover:text-foreground hover:bg-secondary/50 transition-colors"
          >
            <MessageCircle className="w-5 h-5" />
          </Link>
        </header>

        {/* Title */}
        <div className="flex-shrink-0 px-4 pb-2">
          <h1 className="text-base font-medium text-foreground leading-tight tracking-tight">
            {stepData.item.title}
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Step {stepData.stepNumber} of {stepData.totalStepsInItem}
          </p>
        </div>

        {/* Card Area */}
        <main className="flex-1 px-4 py-2 overflow-visible relative flex flex-col min-h-0">
          {/* Pass Overlay - Right Edge */}
          <div 
            className="absolute top-1/2 right-8 -translate-y-1/2 pointer-events-none z-0"
            style={{ 
              opacity: passOpacity,
              transform: `translateY(-50%) scale(${passScale})`,
              transition: isPassLocked ? 'transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1)' : 'none',
            }}
          >
            <Check className="w-24 h-24 text-green-500" strokeWidth={2.5} />
          </div>
          
          {/* Fail Overlay - Left Edge */}
          <div 
            className="absolute top-1/2 left-8 -translate-y-1/2 pointer-events-none z-0"
            style={{ 
              opacity: failOpacity,
              transform: `translateY(-50%) scale(${failScale})`,
              transition: isFailLocked ? 'transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1)' : 'none',
            }}
          >
            <X className="w-24 h-24 text-red-500" strokeWidth={2.5} />
          </div>
          
          {/* Help Icon - Bottom Middle (visible when swiping up) */}
          <div 
            className="absolute bottom-32 left-1/2 -translate-x-1/2 pointer-events-none z-0"
            style={{ 
              opacity: helpIconOpacity,
              transform: `translateX(-50%) scale(${helpIconScale})`,
            }}
          >
            <HelpCircle className="w-24 h-24 text-foreground" strokeWidth={2.5} />
          </div>
          
          {/* Camera Icon - Top Middle (visible when swiping down) */}
          <div 
            className="absolute top-32 left-1/2 -translate-x-1/2 pointer-events-none z-0"
            style={{ 
              opacity: cameraIconOpacity,
              transform: `translateX(-50%) scale(${cameraIconScale})`,
            }}
          >
            <Camera className="w-24 h-24 text-foreground" strokeWidth={2.5} />
          </div>

          {/* Card */}
          <div
            key={`${position.zoneIndex}-${position.itemIndex}-${position.stepIndex}`}
            onMouseDown={handleTouchStart}
            onMouseMove={handleTouchMove}
            onMouseUp={handleTouchEnd}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            className="bg-card border border-border rounded-2xl p-5 flex-1 flex flex-col cursor-grab active:cursor-grabbing touch-none relative z-50 shadow-lg max-w-xl mx-auto w-full min-h-0"
            style={{
              transform: cardTransform,
              opacity: cardState === 'entering' ? 1 : (cardState === 'idle' ? cardFadeFromDrag : cardOpacity),
              transformOrigin: 'center 200%',
              transition: isDragging ? 'none' : 'all 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)',
            }}
          >
            {/* Location Badge */}
            <div className="flex items-center gap-2 bg-secondary rounded-full px-3 py-2 mb-4 self-start">
              <MapPin className="w-4 h-4 text-muted-foreground flex-shrink-0" />
              <p className="text-sm text-foreground">{stepData.item.location}</p>
            </div>

            {/* Main Instruction */}
            <h2 className="text-2xl font-normal text-foreground leading-tight mb-3">
              {stepData.step.instruction}
            </h2>

            {/* Details */}
            {stepData.step.details && (
              <p className="text-sm text-muted-foreground leading-relaxed mb-3">
                {stepData.step.details}
              </p>
            )}

            {/* Warning */}
            {stepData.step.warningNote && (
              <div className="flex items-start gap-3 p-3 bg-warning/10 border border-warning/20 rounded-xl mb-3">
                <AlertTriangle className="w-5 h-5 text-warning mt-0.5 flex-shrink-0" />
                <p className="text-sm text-warning">{stepData.step.warningNote}</p>
              </div>
            )}

            <div className="flex-1 min-h-4" />

            {/* Photos */}
            {photos.length > 0 && (
              <div className="mb-4 grid grid-cols-4 gap-2">
                  {photos.map((photo, idx) => (
                    <div
                      key={idx}
                      className="aspect-square rounded-lg overflow-hidden relative cursor-pointer border border-border"
                      onClick={(e) => handleOpenPhoto(photo, e)}
                    >
                      <img src={photo} alt={`Photo ${idx + 1}`} className="w-full h-full object-cover" />
                    </div>
                  ))}
              </div>
            )}

            {/* Current Result */}
            {currentResult && (
              <div className={`inline-flex items-center gap-2 px-3 py-2 mb-4 text-sm rounded-xl self-start ${
                currentResult.rating === 'good' 
                  ? 'bg-green-500/15 text-green-500 border border-green-500/30' 
                  : currentResult.rating === 'concern'
                  ? 'bg-yellow-500/15 text-yellow-500 border border-yellow-500/30'
                  : 'bg-red-500/15 text-red-500 border border-red-500/30'
              }`}>
                {currentResult.rating === 'good' && <Check className="w-4 h-4" />}
                {currentResult.rating === 'concern' && <AlertTriangle className="w-4 h-4" />}
                {currentResult.rating === 'fail' && <X className="w-4 h-4" />}
                <span className="font-medium">{currentResult.rating}</span>
              </div>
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
        </main>

        {/* Expected Result */}
        {stepData.step.expectedResult && inputMode === 'none' && (
          <div className="flex-shrink-0 px-4 pb-6 max-w-xl mx-auto w-full">
            <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Expected result</p>
            <p className="text-sm text-foreground">{stepData.step.expectedResult}</p>
          </div>
        )}

        {/* Footer Controls */}
        <div className="flex-shrink-0 px-4 pb-3 max-w-xl mx-auto w-full">
          <div className="flex items-center justify-center gap-6">
            <button 
              onClick={handleOpenCamera}
              className="w-12 h-12 flex items-center justify-center text-white hover:text-white/80 transition-colors"
            >
              <Camera className="w-6 h-6" />
            </button>
            <button 
              onClick={handleStartVoice}
              className={`w-12 h-12 flex items-center justify-center transition-colors ${
                isRecording 
                  ? 'text-red-500 animate-pulse' 
                  : 'text-white hover:text-white/80'
              }`}
            >
              <Mic className="w-6 h-6" />
            </button>
            <button 
              onClick={handleToggleFlashlight}
              className={`w-12 h-12 flex items-center justify-center transition-colors ${
                flashlightOn 
                  ? 'text-yellow-500' 
                  : 'text-white hover:text-white/80'
              }`}
            >
              <Flashlight className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Bottom Actions */}
        <div 
          className="flex-shrink-0 px-4 pt-3 max-w-xl mx-auto w-full" 
          style={{ 
            paddingBottom: 'max(env(safe-area-inset-bottom), 20px)',
            opacity: buttonOpacity,
            transition: 'opacity 0.2s',
          }}
        >
          {inputMode === 'none' ? (
            requiresRating ? (
              <div className="flex items-center gap-2">
                {/* Previous */}
                <button
                  onClick={handlePrevious}
                  disabled={stepData.isFirstStep}
                  className="w-14 h-14 flex items-center justify-center rounded-xl border border-border text-white hover:bg-secondary/50 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>

                {/* Fail */}
                <button
                  onClick={handleFail}
                  className="flex-1 h-14 flex items-center justify-center gap-2 rounded-xl border border-red-500/30 text-red-500 hover:bg-red-500/10 transition-colors"
                >
                  <X className="w-6 h-6" />
                </button>

                {/* Pass */}
                <button
                  onClick={handlePass}
                  className="flex-1 h-14 flex items-center justify-center gap-2 rounded-xl border border-green-500/30 text-green-500 hover:bg-green-500/10 transition-colors"
                >
                  <Check className="w-6 h-6" />
                </button>

                {/* Help */}
                <button
                  onClick={handleOpenChat}
                  className="w-14 h-14 flex items-center justify-center rounded-xl border border-border text-white hover:bg-secondary/50 transition-colors"
                >
                  <HelpCircle className="w-5 h-5" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={handlePrevious}
                  disabled={stepData.isFirstStep}
                  className="w-14 h-14 flex items-center justify-center rounded-xl border border-border text-muted-foreground hover:text-foreground hover:bg-secondary/50 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>

                <button
                  onClick={handleNext}
                  className="flex-1 h-14 flex items-center justify-center gap-2 rounded-xl border border-border text-foreground hover:bg-secondary/50 transition-colors"
                >
                  <span>Next</span>
                  <ArrowRight className="w-5 h-5" />
                </button>

          <button 
            onClick={handleOpenChat}
            className="w-10 h-10 flex items-center justify-center rounded-xl text-white hover:bg-secondary/50 transition-colors"
          >
            <MessageCircle className="w-5 h-5" />
          </button>
              </div>
            )
          ) : inputMode === 'voice' ? (
            <div className="space-y-3">
              <div className="bg-card border border-border rounded-2xl p-4">
                <div className="flex items-center gap-3 mb-3">
                  <div className={`w-3 h-3 rounded-full ${isRecording ? 'bg-red-500 animate-pulse' : 'bg-muted'}`} />
                  <p className="text-sm text-muted-foreground">
                    {isRecording ? 'Listening...' : 'Voice note recorded'}
                  </p>
                </div>
                <textarea
                  value={voiceNote}
                  onChange={(e) => setVoiceNote(e.target.value)}
                  placeholder="Transcription will appear here..."
                  className="w-full min-h-[60px] bg-input border border-border text-foreground placeholder:text-muted-foreground rounded-xl p-3 resize-none text-sm"
                />
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => { handleStopVoice(); setInputMode('none'); setVoiceNote(''); }}
                  className="flex-1 h-14 flex items-center justify-center rounded-xl border border-border text-muted-foreground hover:text-foreground transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={() => { if (isRecording) handleStopVoice(); else handleStartVoice(); }}
                  className={`flex-1 h-14 flex items-center justify-center gap-2 rounded-xl transition-colors ${
                    isRecording 
                      ? 'bg-red-500 text-white hover:bg-red-600' 
                      : 'bg-foreground text-background hover:bg-foreground/90'
                  }`}
                >
                  <Mic className="w-5 h-5" />
                  {isRecording ? 'Stop' : 'Start recording'}
                </button>
              </div>
            </div>
          ) : inputMode === 'fail' ? (
            <div className="space-y-3">
              <div className="bg-card border border-border rounded-2xl p-4">
                <p className="text-sm font-medium mb-2 text-red-500">
                  What failed? Describe the issue:
                </p>
                <textarea
                  value={explanation}
                  onChange={(e) => setExplanation(e.target.value)}
                  placeholder="Be specific about what you observed..."
                  className="w-full min-h-[80px] bg-input border border-border text-foreground placeholder:text-muted-foreground rounded-xl p-3 resize-none text-sm"
                  autoFocus
                />
              </div>
              
              {/* Severity Slider */}
              <div className="bg-card border border-border rounded-2xl p-4">
                <p className="text-sm font-medium mb-3 text-foreground">
                  Severity level
                </p>
                <div className="space-y-3">
                  <input
                    type="range"
                    min="1"
                    max="4"
                    value={severity}
                    onChange={(e) => setSeverity(Number(e.target.value))}
                    className="w-full h-2 bg-secondary rounded-full appearance-none cursor-pointer accent-red-500"
                  />
                  <div className="flex justify-between text-xs">
                    <span className={`${severity === 1 ? 'text-yellow-500 font-medium' : 'text-muted-foreground'}`}>Minor</span>
                    <span className={`${severity === 2 ? 'text-orange-500 font-medium' : 'text-muted-foreground'}`}>Moderate</span>
                    <span className={`${severity === 3 ? 'text-red-500 font-medium' : 'text-muted-foreground'}`}>Major</span>
                    <span className={`${severity === 4 ? 'text-red-700 font-medium' : 'text-muted-foreground'}`}>Critical</span>
                  </div>
                </div>
              </div>
              
              <div className="flex gap-2">
                <button
                  onClick={() => setInputMode('none')}
                  className="flex-1 h-14 flex items-center justify-center rounded-xl border border-border text-muted-foreground hover:text-foreground transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSubmitFail}
                  className="flex-1 h-14 flex items-center justify-center gap-2 rounded-xl bg-red-500 text-white hover:bg-red-600 transition-colors"
                >
                  <X className="w-5 h-5" />
                  Save failure
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {/* Chat Sheet - 90% height */}
      {inputMode === 'chat' && (
        <>
          <div 
            className="fixed inset-0 bg-black/60 z-40"
            onClick={handleCloseChat}
          />
          
          <div 
            className="fixed bottom-0 left-0 right-0 z-50 bg-card border-t border-border rounded-t-3xl flex flex-col transition-transform duration-300"
            style={{ 
              height: '90vh',
              transform: `translateY(${chatDragY}px)`,
            }}
            onTouchStart={handleChatTouchStart}
            onTouchMove={handleChatTouchMove}
            onTouchEnd={handleChatTouchEnd}
          >
            {/* Drag Handle */}
            <div className="flex justify-center pt-3 pb-2 cursor-grab active:cursor-grabbing">
              <div className="w-10 h-1 bg-muted-foreground/30 rounded-full" />
            </div>
            
            <div className="px-4 flex-shrink-0">
              <div className="flex justify-center mb-4">
                <div className="bg-secondary rounded-full px-4 py-2">
                  <p className="text-sm text-foreground">
                    I have a question about the {stepData.item.title}
                  </p>
                </div>
              </div>
              
              <p className="text-muted-foreground mb-4">What do you need help with?</p>
            </div>
            
            <div className="flex-1 px-4 overflow-y-auto" style={{ scrollbarWidth: 'none' }} />
            
            <div className="px-4 pb-4 flex-shrink-0">
              <div className="flex gap-2 items-end">
                <div className="flex-1 bg-secondary border border-border rounded-xl p-3">
                  <textarea
                    ref={chatInputRef}
                    value={chatMessage}
                    onChange={(e) => setChatMessage(e.target.value)}
                    onFocus={() => {
                      setTimeout(() => {
                        chatInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                      }, 300);
                    }}
                    placeholder="Type your question..."
                    className="w-full bg-transparent text-foreground placeholder:text-muted-foreground resize-none text-base min-h-[40px]"
                    rows={1}
                  />
                  <div className="flex items-center justify-between mt-2">
                    <button className="text-muted-foreground hover:text-foreground transition-colors">
                      <span className="text-xl">+</span>
                    </button>
                    <button 
                      className="w-10 h-10 flex items-center justify-center rounded-xl bg-foreground text-background hover:bg-foreground/90 transition-colors"
                      onClick={handleCloseChat}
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

      {/* Photo Viewer */}
      {selectedPhoto && (
        <>
          <div 
            className="fixed inset-0 z-[60]"
            style={{
              backgroundColor: `rgba(0,0,0,${photoViewerState === 'opening' || photoViewerState === 'closing' 
                ? 0 
                : Math.max(0, 0.9 - Math.abs(photoDragY) / 400)})`,
              transition: isDraggingPhoto ? 'none' : 'background-color 0.3s ease',
            }}
            onClick={handleClosePhoto}
          />
          <div 
            className="fixed inset-0 z-[61] flex flex-col items-center justify-center pointer-events-none"
            style={{
              transform: `translateY(${photoDragY}px)`,
              opacity: Math.max(0.2, 1 - Math.abs(photoDragY) / 400),
              transition: isDraggingPhoto ? 'none' : 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
            }}
            onTouchStart={(e) => { e.stopPropagation(); handlePhotoTouchStart(e); }}
            onTouchMove={(e) => { e.stopPropagation(); handlePhotoTouchMove(e); }}
            onTouchEnd={(e) => { e.stopPropagation(); handlePhotoTouchEnd(); }}
          >
            <div className="flex-1 flex items-center justify-center w-full px-4 pointer-events-auto">
              <img 
                src={selectedPhoto} 
                alt="Photo detail" 
                className="max-w-full max-h-[70vh] object-contain rounded-xl"
                style={{
                  transform: photoViewerState === 'opening' ? 'scale(0.3)' : photoViewerState === 'closing' ? 'scale(0.3)' : 'scale(1)',
                  opacity: photoViewerState === 'opening' ? 0 : photoViewerState === 'closing' ? 0 : 1,
                  transition: 'transform 0.3s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.3s ease',
                }}
              />
            </div>
            <div 
              className="flex justify-center gap-3 mt-6 pb-8 pointer-events-auto"
              style={{
                opacity: photoViewerState === 'open' && !isDraggingPhoto ? 1 : 0,
                transition: 'opacity 0.2s ease',
              }}
            >
              <button className="w-12 h-12 flex items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors">
                <Pencil className="w-5 h-5" />
              </button>
              <button 
                onClick={() => { const idx = photos.indexOf(selectedPhoto); if (idx !== -1) handleDeletePhoto(idx); }}
                className="w-12 h-12 flex items-center justify-center rounded-full bg-red-500/20 text-red-500 hover:bg-red-500/30 transition-colors"
              >
                <Trash2 className="w-5 h-5" />
              </button>
              <button 
                onClick={handleClosePhoto}
                className="w-12 h-12 flex items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
