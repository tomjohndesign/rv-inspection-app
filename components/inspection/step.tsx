'use client';

import { useState, useRef } from 'react';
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
  Video,
  Mic,
  MessageCircle,
  AlertCircle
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
  
  const currentResult = results[item.id];
  const currentStatus = currentResult?.status || 'pending';
  const itemMedia = media[item.id] || [];
  
  const isLastItem = itemIndex === totalItems - 1;
  
  const handleStatusSelect = (status: InspectionStatus) => {
    setItemStatus(item.id, status);
    
    // Auto-open AI assistant for concern/fail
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
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Item Info */}
        <div className="px-4 py-4 border-b">
          <h2 className="text-xl font-semibold leading-tight">{item.title}</h2>
          <p className="text-sm text-muted-foreground mt-1">{item.description}</p>
          
          {/* Known Issue Warning */}
          {item.knownIssue && (
            <div className="mt-3 p-3 bg-warning/10 border border-warning/30 rounded-lg">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-warning-foreground flex-shrink-0 mt-0.5" />
                <p className="text-xs leading-relaxed">{item.knownIssue}</p>
              </div>
            </div>
          )}
        </div>
        
        {/* Checkpoints */}
        <div className="flex-1 overflow-auto px-4 py-4">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-3">
            Check Points
          </p>
          <ul className="space-y-2">
            {item.checkPoints.map((point, idx) => (
              <li key={idx} className="flex items-start gap-3 text-sm">
                <span className="w-5 h-5 rounded-full bg-muted flex items-center justify-center text-xs flex-shrink-0 mt-0.5">
                  {idx + 1}
                </span>
                <span className="leading-relaxed">{point}</span>
              </li>
            ))}
          </ul>
          
          {/* Guidance */}
          <div className="mt-4 p-3 bg-muted/50 rounded-lg">
            <p className="text-xs font-medium text-muted-foreground mb-1">Guidance</p>
            <p className="text-sm leading-relaxed">{item.guidance}</p>
          </div>
          
          {/* Attached Media */}
          {itemMedia.length > 0 && (
            <div className="mt-4">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">
                Attached ({itemMedia.length})
              </p>
              <div className="flex gap-2 overflow-x-auto pb-2">
                {itemMedia.map((m) => (
                  <div 
                    key={m.id} 
                    className="w-16 h-16 rounded-lg bg-muted flex-shrink-0 overflow-hidden"
                  >
                    {m.type === 'photo' && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={m.dataUrl} alt="Captured" className="w-full h-full object-cover" />
                    )}
                    {m.type === 'video' && (
                      <div className="w-full h-full flex items-center justify-center">
                        <Video className="w-6 h-6 text-muted-foreground" />
                      </div>
                    )}
                    {m.type === 'voice' && (
                      <div className="w-full h-full flex items-center justify-center">
                        <Mic className="w-6 h-6 text-muted-foreground" />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
          
          {/* Current Notes */}
          {currentResult?.notes && (
            <div className="mt-4 p-3 bg-muted/30 rounded-lg border">
              <p className="text-xs font-medium text-muted-foreground mb-1">Notes</p>
              <p className="text-sm whitespace-pre-wrap">{currentResult.notes}</p>
            </div>
          )}
        </div>
        
        {/* Action Bar */}
        <div className="border-t bg-background px-4 py-4 pb-safe">
          {/* Media & Notes Buttons */}
          <div className="flex gap-2 mb-4">
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => openCapture('photo')}
              className="flex-1 h-11 touch-target"
            >
              <Camera className="w-4 h-4 mr-2" />
              Photo
            </Button>
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => openCapture('video')}
              className="flex-1 h-11 touch-target"
            >
              <Video className="w-4 h-4 mr-2" />
              Video
            </Button>
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => openCapture('voice')}
              className="flex-1 h-11 touch-target"
            >
              <Mic className="w-4 h-4 mr-2" />
              Voice
            </Button>
          </div>
          
          {/* Status Buttons */}
          <div className="flex gap-2 mb-4">
            <Button
              onClick={() => handleStatusSelect('good')}
              className={cn(
                "flex-1 h-14 text-base touch-target transition-all",
                currentStatus === 'good' 
                  ? "bg-success text-success-foreground hover:bg-success/90" 
                  : "bg-success/10 text-success hover:bg-success/20 border border-success/30"
              )}
            >
              <Check className="w-5 h-5 mr-2" />
              Good
            </Button>
            <Button
              onClick={() => handleStatusSelect('concern')}
              className={cn(
                "flex-1 h-14 text-base touch-target transition-all",
                currentStatus === 'concern' 
                  ? "bg-warning text-warning-foreground hover:bg-warning/90" 
                  : "bg-warning/10 text-warning-foreground hover:bg-warning/20 border border-warning/30"
              )}
            >
              <AlertTriangle className="w-5 h-5 mr-2" />
              Concern
            </Button>
            <Button
              onClick={() => handleStatusSelect('fail')}
              className={cn(
                "flex-1 h-14 text-base touch-target transition-all",
                currentStatus === 'fail' 
                  ? "bg-destructive text-destructive-foreground hover:bg-destructive/90" 
                  : "bg-destructive/10 text-destructive hover:bg-destructive/20 border border-destructive/30"
              )}
            >
              <X className="w-5 h-5 mr-2" />
              Fail
            </Button>
          </div>
          
          {/* Navigation & AI */}
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={handlePrev}
              disabled={itemIndex === 0}
              className="h-12 touch-target px-4"
            >
              <ChevronLeft className="w-5 h-5" />
            </Button>
            
            <Button
              variant="outline"
              onClick={() => setShowNotes(true)}
              className="h-12 touch-target px-4"
            >
              <MessageCircle className="w-5 h-5" />
            </Button>
            
            <Button
              variant="outline"
              onClick={() => setShowAiAssistant(true)}
              className={cn(
                "h-12 touch-target px-4",
                (currentStatus === 'concern' || currentStatus === 'fail') && "border-primary"
              )}
            >
              AI
            </Button>
            
            <Button
              onClick={handleNext}
              className="flex-1 h-12 touch-target"
            >
              {isLastItem ? 'Finish' : 'Next'}
              {!isLastItem && <ChevronRight className="w-5 h-5 ml-1" />}
            </Button>
          </div>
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
