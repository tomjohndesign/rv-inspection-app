'use client';

import { defineRegistry } from '@json-render/react';
import { shadcnComponents } from '@json-render/shadcn';
import { inspectionCatalog } from './inspection-catalog';
import { useState, useRef } from 'react';
import { Camera, Check, AlertTriangle, X, ChevronRight, Mic, MicOff, Send } from 'lucide-react';
import { cn } from '@/lib/utils';

// Photo Request Component - Terminal style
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
      <div className="border overflow-hidden">
        <img src={preview} alt="Preview" className="w-full aspect-[4/3] object-cover" />
        <div className="p-3 flex gap-2">
          <button
            onClick={retake}
            className="flex-1 h-11 border flex items-center justify-center gap-2 text-sm active:bg-muted"
          >
            retake
          </button>
          <button
            onClick={submitPhoto}
            className="flex-1 h-11 border bg-foreground text-background flex items-center justify-center gap-2 text-sm active:opacity-90"
          >
            use photo
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  if (capturing) {
    return (
      <div className="border overflow-hidden">
        <div className="relative">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="w-full aspect-[4/3] object-cover bg-black"
          />
          <div className="absolute inset-x-0 bottom-0 p-3 flex justify-center">
            <button
              onClick={capturePhoto}
              className="h-14 w-14 border-4 border-foreground bg-background flex items-center justify-center active:scale-95"
            >
              <div className="h-10 w-10 bg-foreground" />
            </button>
          </div>
        </div>
        <button
          onClick={stopCamera}
          className="w-full p-2 text-center text-xs text-muted-foreground active:bg-muted border-t"
        >
          cancel
        </button>
      </div>
    );
  }

  return (
    <div className="border p-3">
      <div className="flex items-start gap-3 mb-3">
        <Camera className="w-4 h-4 mt-0.5 text-muted-foreground flex-shrink-0" />
        <div>
          <p className="text-sm">{props.prompt}</p>
          <p className="text-xs text-muted-foreground mt-1">{props.area}</p>
        </div>
      </div>
      
      {props.tips && props.tips.length > 0 && (
        <ul className="text-xs text-muted-foreground mb-3 space-y-0.5">
          {props.tips.map((tip, i) => (
            <li key={i}>- {tip}</li>
          ))}
        </ul>
      )}
      
      <button
        onClick={startCamera}
        className="w-full h-11 border bg-foreground text-background flex items-center justify-center gap-2 text-sm active:opacity-90"
      >
        <Camera className="w-4 h-4" />
        take photo
      </button>
    </div>
  );
}

// Rating Buttons Component - Terminal style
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
    <div className="border p-3">
      <p className="text-sm mb-2">{props.question}</p>
      {props.stepDescription && (
        <p className="text-xs text-muted-foreground mb-3">{props.stepDescription}</p>
      )}
      
      <div className="flex gap-2">
        <button
          onClick={() => handleSelect('good')}
          disabled={selected !== null}
          className={cn(
            "flex-1 h-11 border flex items-center justify-center gap-2 text-sm transition-colors",
            selected === 'good' && "bg-success text-success-foreground",
            selected === null && "active:bg-success active:text-success-foreground",
            selected !== null && selected !== 'good' && "opacity-30"
          )}
        >
          <Check className="w-4 h-4" />
          good
        </button>
        <button
          onClick={() => handleSelect('concern')}
          disabled={selected !== null}
          className={cn(
            "flex-1 h-11 border flex items-center justify-center gap-2 text-sm transition-colors",
            selected === 'concern' && "bg-warning text-warning-foreground",
            selected === null && "active:bg-warning active:text-warning-foreground",
            selected !== null && selected !== 'concern' && "opacity-30"
          )}
        >
          <AlertTriangle className="w-4 h-4" />
          concern
        </button>
        <button
          onClick={() => handleSelect('fail')}
          disabled={selected !== null}
          className={cn(
            "flex-1 h-11 border flex items-center justify-center gap-2 text-sm transition-colors",
            selected === 'fail' && "bg-destructive text-destructive-foreground",
            selected === null && "active:bg-destructive active:text-destructive-foreground",
            selected !== null && selected !== 'fail' && "opacity-30"
          )}
        >
          <X className="w-4 h-4" />
          fail
        </button>
      </div>
    </div>
  );
}

// Explanation Request Component - Terminal style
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
    <div className="border p-3">
      <div className={cn(
        "flex items-center gap-2 mb-2 text-xs",
        props.rating === 'concern' ? "text-warning" : "text-destructive"
      )}>
        {props.rating === 'concern' ? (
          <AlertTriangle className="w-3 h-3" />
        ) : (
          <X className="w-3 h-3" />
        )}
        {props.rating === 'concern' ? 'concern noted' : 'failure noted'}
      </div>
      
      <p className="text-sm mb-3">{props.prompt}</p>
      
      <div className="relative">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={props.placeholder || 'describe the issue...'}
          rows={3}
          className="w-full p-3 pr-12 border bg-input resize-none text-sm"
        />
        <button
          onClick={() => setIsRecording(!isRecording)}
          className={cn(
            "absolute right-2 bottom-2 h-8 w-8 flex items-center justify-center",
            isRecording ? "bg-destructive text-destructive-foreground" : "text-muted-foreground"
          )}
        >
          {isRecording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
        </button>
      </div>
      
      <button
        onClick={handleSubmit}
        disabled={!text.trim()}
        className="mt-2 w-full h-11 border bg-foreground text-background flex items-center justify-center gap-2 text-sm disabled:opacity-50 active:opacity-90"
      >
        submit
        <Send className="w-3 h-3" />
      </button>
    </div>
  );
}

// Photo Analysis Component - Terminal style
function PhotoAnalysisComponent({ 
  props 
}: { 
  props: { analysis: string; suggestions: string[]; hasIssues: boolean | null };
}) {
  return (
    <div className={cn(
      "border p-3",
      props.hasIssues && "border-warning"
    )}>
      <p className="text-sm mb-2">{props.analysis}</p>
      
      {props.suggestions.length > 0 && (
        <div className="mt-2">
          <p className="text-xs text-muted-foreground mb-1">check:</p>
          <ul className="space-y-0.5">
            {props.suggestions.map((s, i) => (
              <li key={i} className="text-xs flex items-start gap-2">
                <span className="text-muted-foreground">-</span>
                {s}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

// Inspection Summary Component - Terminal style
function InspectionSummaryComponent({ 
  props 
}: { 
  props: { itemTitle: string; status: 'good' | 'concern' | 'fail'; notes: string | null; photoCount: number | null };
}) {
  const statusConfig = {
    good: { border: 'border-success', icon: Check, iconColor: 'text-success' },
    concern: { border: 'border-warning', icon: AlertTriangle, iconColor: 'text-warning' },
    fail: { border: 'border-destructive', icon: X, iconColor: 'text-destructive' },
  };
  
  const config = statusConfig[props.status];
  const Icon = config.icon;

  return (
    <div className={cn("border p-3", config.border)}>
      <div className="flex items-center gap-3">
        <Icon className={cn("w-4 h-4", config.iconColor)} />
        <div className="flex-1">
          <p className="text-sm">{props.itemTitle}</p>
          <p className="text-xs text-muted-foreground">{props.status}</p>
        </div>
        {props.photoCount && props.photoCount > 0 && (
          <span className="text-xs text-muted-foreground">{props.photoCount} photo{props.photoCount > 1 ? 's' : ''}</span>
        )}
      </div>
      {props.notes && (
        <p className="mt-2 text-xs text-muted-foreground">{props.notes}</p>
      )}
    </div>
  );
}

// Navigation Suggestion Component - Terminal style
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
    <div className="border p-3">
      {props.message && (
        <p className="text-xs text-muted-foreground mb-2">{props.message}</p>
      )}
      
      <div className="space-y-1">
        {props.suggestions.map((s, i) => (
          <button
            key={i}
            onClick={() => emit('press', { zoneId: s.zoneId, itemId: s.itemId })}
            className="w-full p-2 border flex items-center justify-between text-sm active:bg-muted"
          >
            <div className="text-left">
              <p>{s.itemTitle}</p>
              <p className="text-xs text-muted-foreground">{s.zoneName}</p>
              {s.reason && <p className="text-xs text-muted-foreground mt-0.5">{s.reason}</p>}
            </div>
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          </button>
        ))}
      </div>
    </div>
  );
}

// Progress Overview Component - Terminal style
function ProgressOverviewComponent({ 
  props 
}: { 
  props: { totalItems: number; completedItems: number; concernCount: number; failCount: number; message: string | null };
}) {
  const percentage = Math.round((props.completedItems / props.totalItems) * 100);
  
  return (
    <div className="border p-3">
      {props.message && (
        <p className="text-sm mb-2">{props.message}</p>
      )}
      
      <div className="flex items-center gap-4">
        <div className="text-2xl font-medium">{percentage}%</div>
        
        <div className="flex-1 space-y-1">
          <p className="text-xs">
            <span>{props.completedItems}</span>
            <span className="text-muted-foreground">/{props.totalItems} items</span>
          </p>
          <div className="h-1 bg-muted overflow-hidden">
            <div 
              className="h-full bg-foreground transition-all"
              style={{ width: `${percentage}%` }}
            />
          </div>
          {(props.concernCount > 0 || props.failCount > 0) && (
            <div className="flex gap-3 text-xs">
              {props.concernCount > 0 && <span className="text-warning">{props.concernCount} concerns</span>}
              {props.failCount > 0 && <span className="text-destructive">{props.failCount} failures</span>}
            </div>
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
