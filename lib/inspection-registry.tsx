'use client';

import { defineRegistry } from '@json-render/react';
import { shadcnComponents } from '@json-render/shadcn';
import { inspectionCatalog } from './inspection-catalog';
import { useState, useRef } from 'react';
import { Camera, Check, AlertTriangle, X, ChevronRight, Mic, MicOff, Send } from 'lucide-react';
import { cn } from '@/lib/utils';

// Photo Request Component
function PhotoRequestComponent({ 
  props, 
  emit 
}: { 
  props: { prompt: string; area: string; itemId: string | null; tips: string[] | null };
  emit: (event: string, data?: unknown) => void;
}) {
  const [capturing, setCapturing] = useState(false);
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
      setCapturing(true);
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
      const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
      setPreview(dataUrl);
      stopCamera();
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setCapturing(false);
  };

  const submitPhoto = () => {
    if (preview) {
      emit('press', { photo: preview, itemId: props.itemId, area: props.area });
    }
  };

  const retake = () => {
    setPreview(null);
    startCamera();
  };

  if (preview) {
    return (
      <div className="rounded-xl border bg-card overflow-hidden">
        <img src={preview} alt="Preview" className="w-full aspect-[4/3] object-cover" />
        <div className="p-4 flex gap-3">
          <button
            onClick={retake}
            className="flex-1 h-12 rounded-lg border flex items-center justify-center gap-2 font-medium active:bg-muted"
          >
            Retake
          </button>
          <button
            onClick={submitPhoto}
            className="flex-1 h-12 rounded-lg bg-foreground text-background flex items-center justify-center gap-2 font-medium active:opacity-90"
          >
            Use Photo
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  if (capturing) {
    return (
      <div className="rounded-xl border bg-card overflow-hidden">
        <div className="relative">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="w-full aspect-[4/3] object-cover bg-black"
          />
          <div className="absolute inset-x-0 bottom-0 p-4 flex justify-center">
            <button
              onClick={capturePhoto}
              className="h-16 w-16 rounded-full bg-white border-4 border-white shadow-lg flex items-center justify-center active:scale-95"
            >
              <div className="h-12 w-12 rounded-full bg-foreground" />
            </button>
          </div>
        </div>
        <button
          onClick={stopCamera}
          className="w-full p-3 text-center text-sm text-muted-foreground active:bg-muted"
        >
          Cancel
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-xl border bg-card p-4">
      <div className="flex items-start gap-3 mb-4">
        <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center flex-shrink-0">
          <Camera className="w-5 h-5" />
        </div>
        <div>
          <p className="font-medium">{props.prompt}</p>
          <p className="text-sm text-muted-foreground mt-1">{props.area}</p>
        </div>
      </div>
      
      {props.tips && props.tips.length > 0 && (
        <ul className="text-sm text-muted-foreground mb-4 space-y-1 pl-4">
          {props.tips.map((tip, i) => (
            <li key={i} className="list-disc">{tip}</li>
          ))}
        </ul>
      )}
      
      <button
        onClick={startCamera}
        className="w-full h-14 rounded-lg bg-foreground text-background flex items-center justify-center gap-2 font-medium active:opacity-90"
      >
        <Camera className="w-5 h-5" />
        Take Photo
      </button>
    </div>
  );
}

// Rating Buttons Component
function RatingButtonsComponent({ 
  props, 
  emit 
}: { 
  props: { question: string; itemId: string; stepDescription: string | null };
  emit: (event: string, data?: unknown) => void;
}) {
  const [selected, setSelected] = useState<'good' | 'concern' | 'fail' | null>(null);

  const handleSelect = (rating: 'good' | 'concern' | 'fail') => {
    setSelected(rating);
    emit('press', { itemId: props.itemId, rating });
  };

  return (
    <div className="rounded-xl border bg-card p-4">
      <p className="font-medium mb-2">{props.question}</p>
      {props.stepDescription && (
        <p className="text-sm text-muted-foreground mb-4">{props.stepDescription}</p>
      )}
      
      <div className="flex gap-3">
        <button
          onClick={() => handleSelect('good')}
          disabled={selected !== null}
          className={cn(
            "flex-1 h-14 rounded-lg border-2 flex items-center justify-center gap-2 font-medium transition-colors",
            selected === 'good' && "bg-green-500 border-green-500 text-white",
            selected === null && "active:bg-green-50 border-green-200",
            selected !== null && selected !== 'good' && "opacity-30"
          )}
        >
          <Check className="w-5 h-5" />
          Good
        </button>
        <button
          onClick={() => handleSelect('concern')}
          disabled={selected !== null}
          className={cn(
            "flex-1 h-14 rounded-lg border-2 flex items-center justify-center gap-2 font-medium transition-colors",
            selected === 'concern' && "bg-amber-500 border-amber-500 text-white",
            selected === null && "active:bg-amber-50 border-amber-200",
            selected !== null && selected !== 'concern' && "opacity-30"
          )}
        >
          <AlertTriangle className="w-5 h-5" />
          Concern
        </button>
        <button
          onClick={() => handleSelect('fail')}
          disabled={selected !== null}
          className={cn(
            "flex-1 h-14 rounded-lg border-2 flex items-center justify-center gap-2 font-medium transition-colors",
            selected === 'fail' && "bg-red-500 border-red-500 text-white",
            selected === null && "active:bg-red-50 border-red-200",
            selected !== null && selected !== 'fail' && "opacity-30"
          )}
        >
          <X className="w-5 h-5" />
          Fail
        </button>
      </div>
    </div>
  );
}

// Explanation Request Component
function ExplanationRequestComponent({ 
  props, 
  emit 
}: { 
  props: { prompt: string; itemId: string; rating: 'concern' | 'fail'; placeholder: string | null };
  emit: (event: string, data?: unknown) => void;
}) {
  const [text, setText] = useState('');
  const [isRecording, setIsRecording] = useState(false);

  const handleSubmit = () => {
    if (text.trim()) {
      emit('press', { itemId: props.itemId, explanation: text.trim(), rating: props.rating });
    }
  };

  return (
    <div className="rounded-xl border bg-card p-4">
      <div className={cn(
        "flex items-center gap-2 mb-3 text-sm font-medium",
        props.rating === 'concern' ? "text-amber-600" : "text-red-600"
      )}>
        {props.rating === 'concern' ? (
          <AlertTriangle className="w-4 h-4" />
        ) : (
          <X className="w-4 h-4" />
        )}
        {props.rating === 'concern' ? 'Concern Noted' : 'Failure Noted'}
      </div>
      
      <p className="font-medium mb-3">{props.prompt}</p>
      
      <div className="relative">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={props.placeholder || 'Describe the issue...'}
          rows={3}
          className="w-full p-3 pr-12 rounded-lg border bg-background resize-none text-base"
        />
        <button
          onClick={() => setIsRecording(!isRecording)}
          className={cn(
            "absolute right-2 bottom-2 h-10 w-10 rounded-lg flex items-center justify-center",
            isRecording ? "bg-red-500 text-white" : "bg-muted"
          )}
        >
          {isRecording ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
        </button>
      </div>
      
      <button
        onClick={handleSubmit}
        disabled={!text.trim()}
        className="mt-3 w-full h-12 rounded-lg bg-foreground text-background flex items-center justify-center gap-2 font-medium disabled:opacity-50 active:opacity-90"
      >
        Submit
        <Send className="w-4 h-4" />
      </button>
    </div>
  );
}

// Photo Analysis Component
function PhotoAnalysisComponent({ 
  props 
}: { 
  props: { analysis: string; suggestions: string[]; hasIssues: boolean | null };
}) {
  return (
    <div className={cn(
      "rounded-xl border p-4",
      props.hasIssues ? "bg-amber-50 border-amber-200" : "bg-card"
    )}>
      <p className="text-sm mb-3">{props.analysis}</p>
      
      {props.suggestions.length > 0 && (
        <div className="mt-3">
          <p className="text-xs font-medium text-muted-foreground mb-2">What to check:</p>
          <ul className="space-y-1">
            {props.suggestions.map((s, i) => (
              <li key={i} className="text-sm flex items-start gap-2">
                <span className="text-muted-foreground">•</span>
                {s}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

// Inspection Summary Component
function InspectionSummaryComponent({ 
  props 
}: { 
  props: { itemTitle: string; status: 'good' | 'concern' | 'fail'; notes: string | null; photoCount: number | null };
}) {
  const statusConfig = {
    good: { bg: 'bg-green-50', border: 'border-green-200', icon: Check, iconColor: 'text-green-600' },
    concern: { bg: 'bg-amber-50', border: 'border-amber-200', icon: AlertTriangle, iconColor: 'text-amber-600' },
    fail: { bg: 'bg-red-50', border: 'border-red-200', icon: X, iconColor: 'text-red-600' },
  };
  
  const config = statusConfig[props.status];
  const Icon = config.icon;

  return (
    <div className={cn("rounded-xl border p-4", config.bg, config.border)}>
      <div className="flex items-center gap-3">
        <div className={cn("h-10 w-10 rounded-full bg-white flex items-center justify-center", config.iconColor)}>
          <Icon className="w-5 h-5" />
        </div>
        <div className="flex-1">
          <p className="font-medium">{props.itemTitle}</p>
          <p className="text-sm text-muted-foreground capitalize">{props.status}</p>
        </div>
        {props.photoCount && props.photoCount > 0 && (
          <span className="text-xs text-muted-foreground">{props.photoCount} photo{props.photoCount > 1 ? 's' : ''}</span>
        )}
      </div>
      {props.notes && (
        <p className="mt-2 text-sm text-muted-foreground">{props.notes}</p>
      )}
    </div>
  );
}

// Navigation Suggestion Component
function NavigationSuggestionComponent({ 
  props, 
  emit 
}: { 
  props: { 
    suggestions: Array<{ zoneId: string; zoneName: string; itemId: string; itemTitle: string; reason: string | null }>;
    message: string | null;
  };
  emit: (event: string, data?: unknown) => void;
}) {
  return (
    <div className="rounded-xl border bg-card p-4">
      {props.message && (
        <p className="text-sm text-muted-foreground mb-3">{props.message}</p>
      )}
      
      <div className="space-y-2">
        {props.suggestions.map((s, i) => (
          <button
            key={i}
            onClick={() => emit('press', { zoneId: s.zoneId, itemId: s.itemId })}
            className="w-full p-3 rounded-lg border flex items-center justify-between active:bg-muted"
          >
            <div className="text-left">
              <p className="font-medium">{s.itemTitle}</p>
              <p className="text-xs text-muted-foreground">{s.zoneName}</p>
              {s.reason && <p className="text-xs text-muted-foreground mt-1">{s.reason}</p>}
            </div>
            <ChevronRight className="w-5 h-5 text-muted-foreground" />
          </button>
        ))}
      </div>
    </div>
  );
}

// Progress Overview Component
function ProgressOverviewComponent({ 
  props 
}: { 
  props: { totalItems: number; completedItems: number; concernCount: number; failCount: number; message: string | null };
}) {
  const percentage = Math.round((props.completedItems / props.totalItems) * 100);
  
  return (
    <div className="rounded-xl border bg-card p-4">
      {props.message && (
        <p className="text-sm mb-3">{props.message}</p>
      )}
      
      <div className="flex items-center gap-4">
        <div className="relative h-16 w-16">
          <svg className="h-16 w-16 -rotate-90" viewBox="0 0 36 36">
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
            <span className="text-sm font-bold">{percentage}%</span>
          </div>
        </div>
        
        <div className="flex-1 space-y-1">
          <p className="text-sm">
            <span className="font-medium">{props.completedItems}</span>
            <span className="text-muted-foreground"> of {props.totalItems} items</span>
          </p>
          {props.concernCount > 0 && (
            <p className="text-sm text-amber-600">{props.concernCount} concern{props.concernCount > 1 ? 's' : ''}</p>
          )}
          {props.failCount > 0 && (
            <p className="text-sm text-red-600">{props.failCount} failure{props.failCount > 1 ? 's' : ''}</p>
          )}
        </div>
      </div>
    </div>
  );
}

// Create the registry
export const { registry } = defineRegistry(inspectionCatalog, {
  components: {
    // Shadcn components
    Card: shadcnComponents.Card,
    Stack: shadcnComponents.Stack,
    Heading: shadcnComponents.Heading,
    Text: shadcnComponents.Text,
    Button: shadcnComponents.Button,
    ButtonGroup: shadcnComponents.ButtonGroup,
    Alert: shadcnComponents.Alert,
    Badge: shadcnComponents.Badge,
    Separator: shadcnComponents.Separator,
    Progress: shadcnComponents.Progress,
    Image: shadcnComponents.Image,
    Input: shadcnComponents.Input,
    Textarea: shadcnComponents.Textarea,
    
    // Custom inspection components
    PhotoRequest: PhotoRequestComponent,
    RatingButtons: RatingButtonsComponent,
    ExplanationRequest: ExplanationRequestComponent,
    PhotoAnalysis: PhotoAnalysisComponent,
    InspectionSummary: InspectionSummaryComponent,
    NavigationSuggestion: NavigationSuggestionComponent,
    ProgressOverview: ProgressOverviewComponent,
  },
  actions: {},
});
