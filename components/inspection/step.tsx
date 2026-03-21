'use client';

import { useState } from 'react';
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
  MessageSquare,
  Sparkles,
  Info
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
  const [showGuidance, setShowGuidance] = useState(false);
  const [captureType, setCaptureType] = useState<'photo' | 'video' | 'voice'>('photo');
  
  const currentResult = results[item.id];
  const currentStatus = currentResult?.status || 'pending';
  const itemMedia = media[item.id] || [];
  
  const isLastItem = itemIndex === totalItems - 1;
  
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

  return (
    <>
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Item Title */}
        <div className="px-4 py-4 border-b">
          <h2 className="text-lg font-semibold leading-tight">{item.title}</h2>
          {item.knownIssue && (
            <p className="text-xs text-muted-foreground mt-1">Known issue flagged</p>
          )}
        </div>
        
        {/* Checkpoints */}
        <div className="flex-1 overflow-auto px-4 py-4">
          <ul className="space-y-3">
            {item.checkPoints.map((point, idx) => (
              <li key={idx} className="flex items-start gap-3">
                <span className="w-5 h-5 rounded-full border flex items-center justify-center text-xs flex-shrink-0 mt-0.5">
                  {idx + 1}
                </span>
                <span className="text-sm leading-relaxed">{point}</span>
              </li>
            ))}
          </ul>
          
          {/* Guidance Toggle */}
          <button
            onClick={() => setShowGuidance(!showGuidance)}
            className="flex items-center gap-2 mt-4 text-sm text-muted-foreground"
          >
            <Info className="w-4 h-4" />
            {showGuidance ? 'Hide guidance' : 'Show guidance'}
          </button>
          
          {showGuidance && (
            <div className="mt-3 p-3 bg-muted rounded-lg">
              <p className="text-sm leading-relaxed">{item.guidance}</p>
              {item.knownIssue && (
                <p className="text-sm leading-relaxed mt-2 pt-2 border-t border-border">
                  <span className="font-medium">Known issue:</span> {item.knownIssue}
                </p>
              )}
            </div>
          )}
          
          {/* Attached Media */}
          {itemMedia.length > 0 && (
            <div className="mt-4 flex gap-2 overflow-x-auto pb-2">
              {itemMedia.map((m) => (
                <button
                  key={m.id}
                  onClick={() => {
                    if (m.type === 'photo') {
                      // Open annotation for photos
                      setCaptureType('photo');
                      setShowMediaCapture(true);
                    }
                  }}
                  className="w-14 h-14 rounded-lg bg-muted flex-shrink-0 overflow-hidden border"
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
          )}
          
          {/* Notes Preview */}
          {currentResult?.notes && (
            <div className="mt-4 p-3 border rounded-lg">
              <p className="text-sm whitespace-pre-wrap">{currentResult.notes}</p>
            </div>
          )}
        </div>
        
        {/* Bottom Actions */}
        <div className="border-t bg-background px-4 py-4 pb-safe">
          {/* Rating Buttons */}
          <div className="flex gap-2 mb-4">
            <Button
              variant="outline"
              onClick={() => handleStatusSelect('good')}
              className={cn(
                "flex-1 h-14 text-base border-2",
                currentStatus === 'good' && "border-foreground bg-foreground text-background"
              )}
            >
              <Check className="w-5 h-5 mr-2" />
              Good
            </Button>
            <Button
              variant="outline"
              onClick={() => handleStatusSelect('concern')}
              className={cn(
                "flex-1 h-14 text-base border-2",
                currentStatus === 'concern' && "border-foreground bg-foreground text-background"
              )}
            >
              <AlertTriangle className="w-5 h-5 mr-2" />
              Concern
            </Button>
            <Button
              variant="outline"
              onClick={() => handleStatusSelect('fail')}
              className={cn(
                "flex-1 h-14 text-base border-2",
                currentStatus === 'fail' && "border-foreground bg-foreground text-background"
              )}
            >
              <X className="w-5 h-5 mr-2" />
              Fail
            </Button>
          </div>
          
          {/* Tools Row */}
          <div className="flex gap-2 mb-4">
            <Button
              variant="outline"
              onClick={() => openCapture('photo')}
              className="flex-1 h-11"
            >
              <Camera className="w-4 h-4" />
            </Button>
            <Button
              variant="outline"
              onClick={() => setShowNotes(true)}
              className="flex-1 h-11"
            >
              <MessageSquare className="w-4 h-4" />
            </Button>
            <Button
              variant="outline"
              onClick={() => setShowAiAssistant(true)}
              className="flex-1 h-11"
            >
              <Sparkles className="w-4 h-4" />
            </Button>
          </div>
          
          {/* Navigation */}
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={handlePrev}
              disabled={itemIndex === 0}
              className="h-12 px-4"
            >
              <ChevronLeft className="w-5 h-5" />
            </Button>
            
            <Button
              onClick={handleNext}
              className="flex-1 h-12"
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
