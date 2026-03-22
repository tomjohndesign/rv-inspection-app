'use client';

import { useState, useRef } from 'react';
import { Camera, Check, AlertTriangle, X, ChevronRight, Mic, MicOff } from 'lucide-react';
import { cn } from '@/lib/utils';

// Photo Request Component
interface PhotoRequestProps {
  area: string;
  guidance: string;
  onPhotoTaken: (dataUrl: string) => void;
  disabled?: boolean;
}

export function PhotoRequest({ area, guidance, onPhotoTaken, disabled }: PhotoRequestProps) {
  const [isCapturing, setIsCapturing] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  
  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } }
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setIsCapturing(true);
    } catch (err) {
      console.error('Camera error:', err);
    }
  };
  
  const capturePhoto = () => {
    if (!videoRef.current) return;
    
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(videoRef.current, 0, 0);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
      setPreview(dataUrl);
      stopCamera();
    }
  };
  
  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    setIsCapturing(false);
  };
  
  const confirmPhoto = () => {
    if (preview) {
      onPhotoTaken(preview);
      setPreview(null);
    }
  };
  
  const retake = () => {
    setPreview(null);
    startCamera();
  };
  
  if (disabled && !preview) {
    return (
      <div className="bg-muted/50 rounded-lg p-4 border">
        <p className="text-sm text-muted-foreground">Photo captured</p>
      </div>
    );
  }
  
  return (
    <div className="bg-muted/30 rounded-lg border overflow-hidden">
      <div className="p-3 border-b">
        <p className="font-medium text-sm">{area}</p>
        <p className="text-xs text-muted-foreground mt-1">{guidance}</p>
      </div>
      
      {!isCapturing && !preview && (
        <button
          onClick={startCamera}
          disabled={disabled}
          className="w-full p-6 flex flex-col items-center gap-2 active:bg-muted/50"
        >
          <div className="w-14 h-14 rounded-full bg-foreground text-background flex items-center justify-center">
            <Camera className="w-6 h-6" />
          </div>
          <span className="text-sm font-medium">Take Photo</span>
        </button>
      )}
      
      {isCapturing && (
        <div className="relative">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            className="w-full aspect-[4/3] object-cover bg-black"
          />
          <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-4">
            <button
              onClick={stopCamera}
              className="h-12 px-6 rounded-full bg-black/50 text-white backdrop-blur"
            >
              Cancel
            </button>
            <button
              onClick={capturePhoto}
              className="w-16 h-16 rounded-full bg-white border-4 border-white/50"
            />
          </div>
        </div>
      )}
      
      {preview && (
        <div className="relative">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview} alt="Preview" className="w-full aspect-[4/3] object-cover" />
          <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-4">
            <button
              onClick={retake}
              className="h-12 px-6 rounded-full bg-black/50 text-white backdrop-blur"
            >
              Retake
            </button>
            <button
              onClick={confirmPhoto}
              className="h-12 px-6 rounded-full bg-white text-black font-medium"
            >
              Use Photo
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// Rating Component
interface RatingRequestProps {
  itemId: string;
  itemTitle: string;
  question: string;
  context?: string | null;
  onRate: (rating: 'good' | 'concern' | 'fail') => void;
  selectedRating?: 'good' | 'concern' | 'fail' | null;
  disabled?: boolean;
  isRecent?: boolean;
}

export function RatingRequest({ 
  itemTitle, 
  question, 
  context, 
  onRate, 
  selectedRating, 
  disabled,
  isRecent 
}: RatingRequestProps) {
  const canChange = isRecent && selectedRating;
  
  return (
    <div className="bg-muted/30 rounded-lg border p-4">
      <p className="font-medium text-sm mb-1">{itemTitle}</p>
      <p className="text-sm mb-3">{question}</p>
      {context && (
        <p className="text-xs text-muted-foreground mb-3">{context}</p>
      )}
      
      <div className="flex gap-2">
        <button
          onClick={() => onRate('good')}
          disabled={disabled && !canChange}
          className={cn(
            "flex-1 h-12 rounded-lg border flex items-center justify-center gap-2 font-medium transition-colors",
            selectedRating === 'good' 
              ? "bg-green-500 text-white border-green-500" 
              : "active:bg-green-50 hover:border-green-300",
            disabled && !canChange && "opacity-50"
          )}
        >
          <Check className="w-5 h-5" />
          Good
        </button>
        
        <button
          onClick={() => onRate('concern')}
          disabled={disabled && !canChange}
          className={cn(
            "flex-1 h-12 rounded-lg border flex items-center justify-center gap-2 font-medium transition-colors",
            selectedRating === 'concern' 
              ? "bg-amber-500 text-white border-amber-500" 
              : "active:bg-amber-50 hover:border-amber-300",
            disabled && !canChange && "opacity-50"
          )}
        >
          <AlertTriangle className="w-5 h-5" />
          Concern
        </button>
        
        <button
          onClick={() => onRate('fail')}
          disabled={disabled && !canChange}
          className={cn(
            "flex-1 h-12 rounded-lg border flex items-center justify-center gap-2 font-medium transition-colors",
            selectedRating === 'fail' 
              ? "bg-red-500 text-white border-red-500" 
              : "active:bg-red-50 hover:border-red-300",
            disabled && !canChange && "opacity-50"
          )}
        >
          <X className="w-5 h-5" />
          Fail
        </button>
      </div>
      
      {canChange && (
        <p className="text-xs text-muted-foreground mt-2 text-center">
          Tap a different option to change your response
        </p>
      )}
    </div>
  );
}

// Explanation Request Component
interface ExplanationRequestProps {
  prompt: string;
  rating: 'concern' | 'fail';
  onSubmit: (explanation: string) => void;
  disabled?: boolean;
}

export function ExplanationRequest({ prompt, rating, onSubmit, disabled }: ExplanationRequestProps) {
  const [text, setText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  
  const startListening = () => {
    if (!('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) return;
    
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    recognitionRef.current = new SpeechRecognition();
    recognitionRef.current.continuous = true;
    recognitionRef.current.interimResults = true;
    
    recognitionRef.current.onresult = (event) => {
      let transcript = '';
      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }
      setText(transcript);
    };
    
    recognitionRef.current.start();
    setIsListening(true);
  };
  
  const stopListening = () => {
    recognitionRef.current?.stop();
    setIsListening(false);
  };
  
  const handleSubmit = () => {
    if (text.trim()) {
      onSubmit(text.trim());
    }
  };
  
  if (disabled) {
    return (
      <div className="bg-muted/50 rounded-lg p-4 border">
        <p className="text-sm text-muted-foreground">Response recorded</p>
      </div>
    );
  }
  
  return (
    <div className={cn(
      "rounded-lg border p-4",
      rating === 'concern' ? "bg-amber-50 border-amber-200" : "bg-red-50 border-red-200"
    )}>
      <p className="text-sm font-medium mb-3">{prompt}</p>
      
      <div className="relative">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Describe the issue..."
          className="w-full h-24 p-3 pr-12 rounded-lg border bg-background resize-none text-base"
        />
        <button
          onClick={isListening ? stopListening : startListening}
          className={cn(
            "absolute right-2 top-2 w-10 h-10 rounded-full flex items-center justify-center",
            isListening ? "bg-red-500 text-white" : "bg-muted"
          )}
        >
          {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
        </button>
      </div>
      
      <button
        onClick={handleSubmit}
        disabled={!text.trim()}
        className="w-full h-12 mt-3 rounded-lg bg-foreground text-background font-medium disabled:opacity-50"
      >
        Submit
      </button>
    </div>
  );
}

// Suggestion Component
interface SuggestionItem {
  zoneId: string;
  zoneName: string;
  itemId?: string | null;
  itemTitle?: string | null;
  reason: string;
}

interface SuggestNextAreaProps {
  suggestions: SuggestionItem[];
  currentAreaComplete: boolean;
  onSelect: (suggestion: SuggestionItem) => void;
  disabled?: boolean;
}

export function SuggestNextArea({ suggestions, currentAreaComplete, onSelect, disabled }: SuggestNextAreaProps) {
  return (
    <div className="bg-muted/30 rounded-lg border overflow-hidden">
      {currentAreaComplete && (
        <div className="p-3 border-b bg-green-50">
          <p className="text-sm font-medium text-green-700">Area complete!</p>
        </div>
      )}
      
      <div className="p-2">
        <p className="text-xs text-muted-foreground px-2 py-1">Suggested next:</p>
        {suggestions.map((s, i) => (
          <button
            key={i}
            onClick={() => onSelect(s)}
            disabled={disabled}
            className="w-full p-3 flex items-center justify-between rounded-lg hover:bg-muted/50 active:bg-muted disabled:opacity-50"
          >
            <div className="text-left">
              <p className="font-medium text-sm">{s.itemTitle || s.zoneName}</p>
              <p className="text-xs text-muted-foreground">{s.reason}</p>
            </div>
            <ChevronRight className="w-5 h-5 text-muted-foreground" />
          </button>
        ))}
      </div>
    </div>
  );
}

// Progress Display Component
interface ProgressDisplayProps {
  message: string;
  progress: {
    total: number;
    completed: number;
    concerns: number;
    failures: number;
  };
}

export function ProgressDisplay({ message, progress }: ProgressDisplayProps) {
  const percentage = progress.total > 0 ? (progress.completed / progress.total) * 100 : 0;
  
  return (
    <div className="bg-muted/30 rounded-lg border p-4">
      <p className="text-sm mb-3">{message}</p>
      
      <div className="flex items-center gap-4">
        <div className="relative w-16 h-16">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
            <path
              d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              className="text-muted"
            />
            <path
              d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeDasharray={`${percentage}, 100`}
              className="text-foreground"
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-sm font-medium">{Math.round(percentage)}%</span>
          </div>
        </div>
        
        <div className="flex-1 text-sm">
          <p>{progress.completed} of {progress.total} items checked</p>
          <div className="flex gap-4 mt-1 text-xs text-muted-foreground">
            {progress.concerns > 0 && <span className="text-amber-600">{progress.concerns} concerns</span>}
            {progress.failures > 0 && <span className="text-red-600">{progress.failures} failures</span>}
          </div>
        </div>
      </div>
    </div>
  );
}
