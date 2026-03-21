'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useInspectionStore } from '@/lib/inspection-store';
import { ZONES, getItemById } from '@/lib/inspection-data';
import { Button } from '@/components/ui/button';
import { 
  ChevronLeft, 
  Share2, 
  FileText, 
  Check, 
  AlertTriangle, 
  X,
  ChevronDown,
  ChevronUp,
  Camera,
  Loader2
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useNativeBack, useSwipeBack } from '@/hooks/use-native-navigation';

// Simple markdown renderer
function renderMarkdown(text: string) {
  const lines = text.split('\n');
  const elements: React.ReactNode[] = [];
  let listItems: string[] = [];
  
  const flushList = () => {
    if (listItems.length > 0) {
      elements.push(
        <ul key={`list-${elements.length}`} className="list-disc list-inside space-y-1 my-2">
          {listItems.map((item, i) => (
            <li key={i} className="text-sm">{item}</li>
          ))}
        </ul>
      );
      listItems = [];
    }
  };
  
  lines.forEach((line, i) => {
    const trimmed = line.trim();
    
    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      listItems.push(trimmed.slice(2));
      return;
    }
    
    if (/^\d+\.\s/.test(trimmed)) {
      listItems.push(trimmed.replace(/^\d+\.\s/, ''));
      return;
    }
    
    flushList();
    
    if (trimmed.startsWith('### ')) {
      elements.push(<h4 key={i} className="font-semibold text-sm mt-3 mb-1">{trimmed.slice(4)}</h4>);
      return;
    }
    if (trimmed.startsWith('## ')) {
      elements.push(<h3 key={i} className="font-semibold mt-3 mb-1">{trimmed.slice(3)}</h3>);
      return;
    }
    
    if (!trimmed) {
      elements.push(<div key={i} className="h-2" />);
      return;
    }
    
    elements.push(<p key={i} className="text-sm leading-relaxed">{trimmed}</p>);
  });
  
  flushList();
  return <div className="space-y-1">{elements}</div>;
}

export default function ReportPage() {
  const router = useRouter();
  const goBack = useNativeBack('/');
  const { 
    inspectorName, 
    dealershipName, 
    vin, 
    startedAt, 
    completedAt,
    stepResults, 
    stepMedia,
    stepNotes,
    globalAiHistory,
    getStepKey
  } = useInspectionStore();
  
  // Enable swipe from left edge to go back
  useSwipeBack(goBack);
  
  const [expandedZones, setExpandedZones] = useState<Set<string>>(new Set());
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedSummary, setGeneratedSummary] = useState<string | null>(null);
  
  const toggleZone = (zoneId: string) => {
    setExpandedZones(prev => {
      const next = new Set(prev);
      if (next.has(zoneId)) {
        next.delete(zoneId);
      } else {
        next.add(zoneId);
      }
      return next;
    });
  };
  
  // Aggregate step results by item
  const allStepResults = Object.entries(stepResults);
  const concerns = allStepResults.filter(([, r]) => r.status === 'concern');
  const failures = allStepResults.filter(([, r]) => r.status === 'fail');
  const goods = allStepResults.filter(([, r]) => r.status === 'good');
  const totalChecked = allStepResults.filter(([, r]) => r.status !== 'pending').length;
  
  // Group results by zone and item
  const resultsByZone = ZONES.map(zone => {
    const zoneItems = zone.items.map(item => {
      // Get all step results for this item
      const itemStepResults = allStepResults
        .filter(([key]) => key.startsWith(`${item.id}:`))
        .map(([key, result]) => {
          const stepIndex = parseInt(key.split(':')[1]);
          const stepMediaItems = stepMedia[key] || [];
          const notes = stepNotes[key] || '';
          return { stepIndex, result, media: stepMediaItems, notes };
        });
      
      if (itemStepResults.length === 0) return null;
      
      const hasConcerns = itemStepResults.some(s => s.result?.status === 'concern');
      const hasFailures = itemStepResults.some(s => s.result?.status === 'fail');
      
      return {
        item,
        steps: itemStepResults,
        hasConcerns,
        hasFailures,
      };
    }).filter(Boolean);
    
    return {
      zone,
      items: zoneItems,
      hasConcerns: zoneItems.some(i => i?.hasConcerns),
      hasFailures: zoneItems.some(i => i?.hasFailures),
    };
  }).filter(z => z.items.length > 0);
  
  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'G3970 Inspection Report',
          text: `Inspection report for ${vin || 'Brinkley G3970'}`,
          url: window.location.href,
        });
      } catch {
        // Cancelled
      }
    } else {
      await navigator.clipboard.writeText(window.location.href);
    }
  };
  
  const generateSummary = async () => {
    setIsGenerating(true);
    try {
      // Build issue data from step results
      const issueData = [...concerns, ...failures].map(([key, result]) => {
        const [itemId, stepIndexStr] = key.split(':');
        const stepIndex = parseInt(stepIndexStr);
        const itemData = getItemById(itemId);
        const notes = stepNotes[key] || '';
        return {
          item: itemData?.item.title,
          zone: itemData?.zone.name,
          step: itemData?.item.steps[stepIndex]?.instruction,
          status: result.status,
          notes,
        };
      });
      
      const response = await fetch('/api/generate-summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inspectorName,
          dealershipName,
          vin,
          startedAt,
          completedAt,
          totalChecked,
          concerns: concerns.length,
          failures: failures.length,
          issues: issueData,
          aiHistory: globalAiHistory,
        }),
      });
      
      if (!response.ok) throw new Error('Failed to generate summary');
      
      const data = await response.json();
      setGeneratedSummary(data.summary);
    } catch (error) {
      console.error('Error generating summary:', error);
    } finally {
      setIsGenerating(false);
    }
  };
  
  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-background border-b pt-safe">
        <div className="flex items-center justify-between px-2 py-2">
          <button 
            onClick={goBack}
            className="h-11 w-11 flex items-center justify-center rounded-lg active:bg-muted"
            aria-label="Go back"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          
          <h1 className="font-semibold">Report</h1>
          
          <button 
            onClick={handleShare}
            className="h-11 w-11 flex items-center justify-center rounded-lg active:bg-muted"
            aria-label="Share"
          >
            <Share2 className="w-5 h-5" />
          </button>
        </div>
      </header>
      
      <div className="flex-1 overflow-auto native-scroll">
        <div className="px-4 py-6 space-y-6">
          {/* Header Info */}
          <div className="border rounded-lg p-4">
            <h2 className="font-semibold mb-3">2026 Brinkley G3970</h2>
            
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <span className="text-muted-foreground">Inspector</span>
                <p>{inspectorName || 'Unknown'}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Dealer</span>
                <p>{dealershipName || '-'}</p>
              </div>
              {startedAt && (
                <div className="col-span-2">
                  <span className="text-muted-foreground">Date</span>
                  <p>{formatDate(startedAt)}</p>
                </div>
              )}
            </div>
          </div>
          
          {/* Summary Stats */}
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="border rounded-lg p-3">
              <p className="text-2xl font-semibold">{goods.length}</p>
              <p className="text-xs text-muted-foreground">Good</p>
            </div>
            <div className="border rounded-lg p-3">
              <p className="text-2xl font-semibold">{concerns.length}</p>
              <p className="text-xs text-muted-foreground">Concerns</p>
            </div>
            <div className="border rounded-lg p-3">
              <p className="text-2xl font-semibold">{failures.length}</p>
              <p className="text-xs text-muted-foreground">Failures</p>
            </div>
          </div>
          
          {/* Generate Summary */}
          {(concerns.length > 0 || failures.length > 0) && !generatedSummary && (
            <Button
              onClick={generateSummary}
              disabled={isGenerating}
              className="w-full h-12"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <FileText className="w-4 h-4 mr-2" />
                  Generate Dealer Summary
                </>
              )}
            </Button>
          )}
          
          {/* Generated Summary */}
          {generatedSummary && (
            <div className="border rounded-lg p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-sm">Dealer Summary</h3>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigator.clipboard.writeText(generatedSummary)}
                >
                  Copy
                </Button>
              </div>
              {renderMarkdown(generatedSummary)}
            </div>
          )}
          
          {/* Results by Zone */}
          <div className="space-y-3">
            <h3 className="font-semibold text-sm">Detailed Results</h3>
            
            {resultsByZone.map(({ zone, items: zoneItems, hasConcerns, hasFailures }) => (
              <div key={zone.id} className="border rounded-lg overflow-hidden">
                <button
                  onClick={() => toggleZone(zone.id)}
                  className="w-full flex items-center justify-between p-3 text-left"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">{zone.name}</span>
                    {hasFailures && <X className="w-3 h-3" />}
                    {hasConcerns && !hasFailures && <AlertTriangle className="w-3 h-3" />}
                  </div>
                  {expandedZones.has(zone.id) ? (
                    <ChevronUp className="w-4 h-4 text-muted-foreground" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-muted-foreground" />
                  )}
                </button>
                
                {expandedZones.has(zone.id) && (
                  <div className="border-t divide-y">
                    {zoneItems.map((itemData) => {
                      if (!itemData) return null;
                      const { item, steps, hasConcerns: itemHasConcerns, hasFailures: itemHasFailures } = itemData;
                      const allPhotos = steps.flatMap(s => s.media.filter(m => m.type === 'photo'));
                      
                      return (
                        <div key={item.id} className="p-3">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium">{item.title}</p>
                              <p className="text-xs text-muted-foreground">
                                {steps.length} step{steps.length !== 1 ? 's' : ''} checked
                              </p>
                            </div>
                            <div className={cn(
                              "w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0",
                              !itemHasConcerns && !itemHasFailures && "bg-muted",
                              itemHasConcerns && !itemHasFailures && "bg-amber-500/20",
                              itemHasFailures && "bg-red-500/20"
                            )}>
                              {!itemHasConcerns && !itemHasFailures && <Check className="w-3 h-3" />}
                              {itemHasConcerns && !itemHasFailures && <AlertTriangle className="w-3 h-3 text-amber-600" />}
                              {itemHasFailures && <X className="w-3 h-3 text-red-600" />}
                            </div>
                          </div>
                          
                          {/* Step details with issues */}
                          {steps.filter(s => s.result?.status !== 'good').map(s => (
                            <div key={s.stepIndex} className="mt-2 pl-3 border-l-2 border-muted">
                              <p className="text-xs text-muted-foreground">
                                Step {s.stepIndex + 1}: {item.steps[s.stepIndex]?.instruction}
                              </p>
                              {s.notes && (
                                <p className="text-xs mt-1">{s.notes}</p>
                              )}
                            </div>
                          ))}
                          
                          {/* Photos */}
                          {allPhotos.length > 0 && (
                            <div className="flex gap-2 mt-2 overflow-x-auto">
                              {allPhotos.map(m => (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img 
                                  key={m.id}
                                  src={m.dataUrl} 
                                  alt=""
                                  className="w-16 h-16 rounded object-cover flex-shrink-0"
                                />
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
          
          {/* Actions */}
          <div className="flex gap-3 pt-4 pb-safe">
            <Button
              variant="outline"
              onClick={() => router.push('/inspect')}
              className="flex-1 h-12"
            >
              Continue
            </Button>
            <Button
              onClick={handleShare}
              className="flex-1 h-12"
            >
              Share
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
