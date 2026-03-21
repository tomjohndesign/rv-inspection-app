'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useInspectionStore } from '@/lib/inspection-store';
import { ZONES, getItemById } from '@/lib/inspection-data';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Home, 
  Share2, 
  FileText, 
  Check, 
  AlertTriangle, 
  X,
  ChevronDown,
  ChevronUp,
  Camera,
  Video,
  Mic,
  MessageCircle,
  Loader2
} from 'lucide-react';
import { cn } from '@/lib/utils';

export default function ReportPage() {
  const router = useRouter();
  const { 
    inspectorName, 
    dealershipName, 
    vin, 
    startedAt, 
    completedAt,
    results, 
    media,
    aiConversations 
  } = useInspectionStore();
  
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
  
  // Calculate stats
  const allResults = Object.values(results);
  const concerns = allResults.filter(r => r.status === 'concern');
  const failures = allResults.filter(r => r.status === 'fail');
  const goods = allResults.filter(r => r.status === 'good');
  const totalChecked = allResults.filter(r => r.status !== 'pending').length;
  
  // Group results by zone
  const resultsByZone = ZONES.map(zone => {
    const zoneResults = zone.items.map(item => ({
      item,
      result: results[item.id],
      itemMedia: media[item.id] || [],
      aiHistory: aiConversations[item.id] || [],
    })).filter(r => r.result);
    
    return {
      zone,
      results: zoneResults,
      hasConcerns: zoneResults.some(r => r.result?.status === 'concern'),
      hasFailures: zoneResults.some(r => r.result?.status === 'fail'),
    };
  }).filter(z => z.results.length > 0);
  
  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'G3970 Inspection Report',
          text: `Inspection report for ${vin || 'Brinkley G3970'}`,
          url: window.location.href,
        });
      } catch (err) {
        // User cancelled
      }
    } else {
      // Fallback to clipboard
      await navigator.clipboard.writeText(window.location.href);
      alert('Link copied to clipboard');
    }
  };
  
  const generateSummary = async () => {
    setIsGenerating(true);
    try {
      const issueData = [...concerns, ...failures].map(r => {
        const itemData = getItemById(r.itemId);
        return {
          item: itemData?.item.title,
          zone: itemData?.zone.name,
          status: r.status,
          notes: r.notes,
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
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-background border-b pt-safe">
        <div className="flex items-center justify-between px-4 py-3">
          <Button 
            variant="ghost" 
            size="icon"
            onClick={() => router.push('/')}
            className="touch-target"
          >
            <Home className="w-5 h-5" />
          </Button>
          
          <h1 className="font-semibold">Inspection Report</h1>
          
          <Button 
            variant="ghost" 
            size="icon"
            onClick={handleShare}
            className="touch-target"
          >
            <Share2 className="w-5 h-5" />
          </Button>
        </div>
      </header>
      
      <ScrollArea className="flex-1">
        <div className="px-4 py-6 space-y-6">
          {/* Header Info */}
          <div className="bg-card border rounded-xl p-4">
            <h2 className="text-lg font-semibold mb-1">2026 Brinkley G3970</h2>
            {vin && <p className="text-sm text-muted-foreground font-mono">{vin}</p>}
            
            <div className="grid grid-cols-2 gap-3 mt-4 text-sm">
              <div>
                <span className="text-muted-foreground">Inspector</span>
                <p className="font-medium">{inspectorName || 'Unknown'}</p>
              </div>
              {dealershipName && (
                <div>
                  <span className="text-muted-foreground">Dealership</span>
                  <p className="font-medium">{dealershipName}</p>
                </div>
              )}
              {startedAt && (
                <div>
                  <span className="text-muted-foreground">Started</span>
                  <p className="font-medium">{formatDate(startedAt)}</p>
                </div>
              )}
              {completedAt && (
                <div>
                  <span className="text-muted-foreground">Completed</span>
                  <p className="font-medium">{formatDate(completedAt)}</p>
                </div>
              )}
            </div>
          </div>
          
          {/* Summary Stats */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-success/10 border border-success/30 rounded-xl p-4 text-center">
              <div className="flex justify-center mb-2">
                <Check className="w-6 h-6 text-success" />
              </div>
              <p className="text-2xl font-bold text-success">{goods.length}</p>
              <p className="text-xs text-muted-foreground">Good</p>
            </div>
            
            <div className="bg-warning/10 border border-warning/30 rounded-xl p-4 text-center">
              <div className="flex justify-center mb-2">
                <AlertTriangle className="w-6 h-6 text-warning-foreground" />
              </div>
              <p className="text-2xl font-bold text-warning-foreground">{concerns.length}</p>
              <p className="text-xs text-muted-foreground">Concerns</p>
            </div>
            
            <div className="bg-destructive/10 border border-destructive/30 rounded-xl p-4 text-center">
              <div className="flex justify-center mb-2">
                <X className="w-6 h-6 text-destructive" />
              </div>
              <p className="text-2xl font-bold text-destructive">{failures.length}</p>
              <p className="text-xs text-muted-foreground">Failures</p>
            </div>
          </div>
          
          {/* Generate Summary Button */}
          {(concerns.length > 0 || failures.length > 0) && !generatedSummary && (
            <Button
              onClick={generateSummary}
              disabled={isGenerating}
              className="w-full h-12 touch-target"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Generating Summary...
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
            <div className="bg-card border rounded-xl p-4">
              <h3 className="font-semibold mb-2 flex items-center gap-2">
                <FileText className="w-4 h-4" />
                Summary for Dealer
              </h3>
              <div className="text-sm whitespace-pre-wrap leading-relaxed">
                {generatedSummary}
              </div>
              <Button
                variant="outline"
                size="sm"
                className="mt-3"
                onClick={() => {
                  navigator.clipboard.writeText(generatedSummary);
                  alert('Summary copied to clipboard');
                }}
              >
                Copy to Clipboard
              </Button>
            </div>
          )}
          
          {/* Results by Zone */}
          <div className="space-y-3">
            <h3 className="font-semibold">Detailed Results</h3>
            
            {resultsByZone.map(({ zone, results: zoneResults, hasConcerns, hasFailures }) => (
              <div key={zone.id} className="border rounded-xl overflow-hidden">
                <button
                  onClick={() => toggleZone(zone.id)}
                  className="w-full flex items-center justify-between p-4 text-left touch-target"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-medium">{zone.shortName}</span>
                    <span className="text-sm text-muted-foreground">
                      {zoneResults.length} items
                    </span>
                    {hasFailures && (
                      <span className="w-2 h-2 rounded-full bg-destructive" />
                    )}
                    {hasConcerns && !hasFailures && (
                      <span className="w-2 h-2 rounded-full bg-warning" />
                    )}
                  </div>
                  {expandedZones.has(zone.id) ? (
                    <ChevronUp className="w-5 h-5 text-muted-foreground" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-muted-foreground" />
                  )}
                </button>
                
                {expandedZones.has(zone.id) && (
                  <div className="border-t divide-y">
                    {zoneResults.map(({ item, result, itemMedia, aiHistory }) => (
                      <div key={item.id} className="p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1">
                            <p className="font-medium text-sm">{item.title}</p>
                            {result?.notes && (
                              <p className="text-sm text-muted-foreground mt-1 whitespace-pre-wrap">
                                {result.notes}
                              </p>
                            )}
                          </div>
                          <div className={cn(
                            "w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0",
                            result?.status === 'good' && "bg-success/20",
                            result?.status === 'concern' && "bg-warning/20",
                            result?.status === 'fail' && "bg-destructive/20"
                          )}>
                            {result?.status === 'good' && <Check className="w-4 h-4 text-success" />}
                            {result?.status === 'concern' && <AlertTriangle className="w-4 h-4 text-warning-foreground" />}
                            {result?.status === 'fail' && <X className="w-4 h-4 text-destructive" />}
                          </div>
                        </div>
                        
                        {/* Media indicators */}
                        {(itemMedia.length > 0 || aiHistory.length > 0) && (
                          <div className="flex gap-2 mt-2">
                            {itemMedia.filter(m => m.type === 'photo').length > 0 && (
                              <span className="text-xs flex items-center gap-1 text-muted-foreground">
                                <Camera className="w-3 h-3" />
                                {itemMedia.filter(m => m.type === 'photo').length}
                              </span>
                            )}
                            {itemMedia.filter(m => m.type === 'video').length > 0 && (
                              <span className="text-xs flex items-center gap-1 text-muted-foreground">
                                <Video className="w-3 h-3" />
                                {itemMedia.filter(m => m.type === 'video').length}
                              </span>
                            )}
                            {itemMedia.filter(m => m.type === 'voice').length > 0 && (
                              <span className="text-xs flex items-center gap-1 text-muted-foreground">
                                <Mic className="w-3 h-3" />
                                {itemMedia.filter(m => m.type === 'voice').length}
                              </span>
                            )}
                            {aiHistory.length > 0 && (
                              <span className="text-xs flex items-center gap-1 text-muted-foreground">
                                <MessageCircle className="w-3 h-3" />
                                AI
                              </span>
                            )}
                          </div>
                        )}
                        
                        {/* Media gallery */}
                        {itemMedia.filter(m => m.type === 'photo').length > 0 && (
                          <div className="flex gap-2 mt-3 overflow-x-auto">
                            {itemMedia.filter(m => m.type === 'photo').map(m => (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img 
                                key={m.id}
                                src={m.dataUrl} 
                                alt="Inspection photo"
                                className="w-20 h-20 rounded-lg object-cover flex-shrink-0"
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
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
              className="flex-1 h-12 touch-target"
            >
              Continue Inspecting
            </Button>
            <Button
              onClick={handleShare}
              className="flex-1 h-12 touch-target"
            >
              <Share2 className="w-4 h-4 mr-2" />
              Share Report
            </Button>
          </div>
        </div>
      </ScrollArea>
    </div>
  );
}
