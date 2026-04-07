'use client';

import { useRouter } from 'next/navigation';
import { ArrowLeft, Check, AlertTriangle, XCircle, Share, Printer, Camera } from 'lucide-react';
import { useChatInspectionStore } from '@/lib/chat-inspection-store';
import { ZONES } from '@/lib/inspection-data';
import { cn } from '@/lib/utils';

export default function ChatReportPage() {
  const router = useRouter();
  const { 
    results, 
    getOverallProgress, 
    startedAt, 
    inspectorName, 
    dealershipName 
  } = useChatInspectionStore();
  
  const allItems = ZONES.flatMap(z => z.items.map(item => ({ id: item.id, steps: item.steps })));
  const overall = getOverallProgress(allItems);
  const percentage = overall.total > 0 ? Math.round((overall.completed / overall.total) * 100) : 0;
  
  // Group results by zone
  const zoneResults = ZONES.map(zone => {
    const items = zone.items.map(item => ({
      ...item,
      result: results[item.id],
    })).filter(item => item.result);
    
    return {
      zone,
      items,
      concerns: items.filter(i => i.result?.status === 'concern').length,
      failures: items.filter(i => i.result?.status === 'fail').length,
    };
  }).filter(z => z.items.length > 0);
  
  const allConcerns = zoneResults.flatMap(z => 
    z.items.filter(i => i.result?.status === 'concern').map(i => ({
      zone: z.zone.name,
      item: i.title,
      explanation: i.result?.explanation,
      photos: i.result?.photos || [],
    }))
  );
  
  const allFailures = zoneResults.flatMap(z => 
    z.items.filter(i => i.result?.status === 'fail').map(i => ({
      zone: z.zone.name,
      item: i.title,
      explanation: i.result?.explanation,
      photos: i.result?.photos || [],
    }))
  );
  
  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'RV Inspection Report',
          text: `Inspection Report - ${new Date(startedAt || Date.now()).toLocaleDateString()}`,
        });
      } catch (err) {
        console.error('Share failed:', err);
      }
    }
  };
  
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-background border-b pt-safe">
        <div className="flex items-center justify-between px-4 py-3">
          <button
            onClick={() => router.back()}
            className="h-11 w-11 flex items-center justify-center rounded-lg active:bg-muted"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          
          <h1 className="font-semibold">Inspection Report</h1>
          
          <div className="flex gap-1">
            <button
              onClick={handleShare}
              className="h-11 w-11 flex items-center justify-center rounded-lg active:bg-muted"
            >
              <Share className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>
      
      <main className="p-4 pb-safe max-w-2xl mx-auto">
        {/* Summary Card */}
        <div className="border rounded-xl p-4 mb-6">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h2 className="font-semibold">2026 Brinkley G3970</h2>
              <p className="text-sm text-muted-foreground">
                {new Date(startedAt || Date.now()).toLocaleDateString('en-US', {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </p>
            </div>
            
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
                  className={cn(
                    allFailures.length > 0 ? "text-red-500" :
                    allConcerns.length > 0 ? "text-amber-500" : "text-green-500"
                  )}
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-sm font-semibold">{percentage}%</span>
              </div>
            </div>
          </div>
          
          <div className="grid grid-cols-3 gap-4 text-center">
            <div className="p-3 rounded-lg bg-green-50">
              <Check className="w-5 h-5 text-green-600 mx-auto mb-1" />
              <p className="text-lg font-semibold text-green-600">
                {overall.completed - overall.concerns - overall.failures}
              </p>
              <p className="text-xs text-green-600">Good</p>
            </div>
            
            <div className="p-3 rounded-lg bg-amber-50">
              <AlertTriangle className="w-5 h-5 text-amber-600 mx-auto mb-1" />
              <p className="text-lg font-semibold text-amber-600">{overall.concerns}</p>
              <p className="text-xs text-amber-600">Concerns</p>
            </div>
            
            <div className="p-3 rounded-lg bg-red-50">
              <XCircle className="w-5 h-5 text-red-600 mx-auto mb-1" />
              <p className="text-lg font-semibold text-red-600">{overall.failures}</p>
              <p className="text-xs text-red-600">Failures</p>
            </div>
          </div>
          
          <div className="mt-4 pt-4 border-t text-sm text-muted-foreground">
            <p>Inspector: {inspectorName}</p>
            <p>Location: {dealershipName}</p>
          </div>
        </div>
        
        {/* Failures Section */}
        {allFailures.length > 0 && (
          <div className="mb-6">
            <h3 className="font-semibold text-red-600 mb-3 flex items-center gap-2">
              <XCircle className="w-5 h-5" />
              Failures ({allFailures.length})
            </h3>
            
            <div className="space-y-3">
              {allFailures.map((item, i) => (
                <div key={i} className="border border-red-200 rounded-lg p-4 bg-red-50">
                  <p className="font-medium text-sm">{item.item}</p>
                  <p className="text-xs text-muted-foreground mb-2">{item.zone}</p>
                  {item.explanation && (
                    <p className="text-sm">{item.explanation}</p>
                  )}
                  {item.photos.length > 0 && (
                    <div className="flex gap-2 mt-2">
                      {item.photos.map((photo, j) => (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img 
                          key={j} 
                          src={photo} 
                          alt={`Issue photo ${j + 1}`}
                          className="w-20 h-20 object-cover rounded-lg"
                        />
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
        
        {/* Concerns Section */}
        {allConcerns.length > 0 && (
          <div className="mb-6">
            <h3 className="font-semibold text-amber-600 mb-3 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5" />
              Concerns ({allConcerns.length})
            </h3>
            
            <div className="space-y-3">
              {allConcerns.map((item, i) => (
                <div key={i} className="border border-amber-200 rounded-lg p-4 bg-amber-50">
                  <p className="font-medium text-sm">{item.item}</p>
                  <p className="text-xs text-muted-foreground mb-2">{item.zone}</p>
                  {item.explanation && (
                    <p className="text-sm">{item.explanation}</p>
                  )}
                  {item.photos.length > 0 && (
                    <div className="flex gap-2 mt-2">
                      {item.photos.map((photo, j) => (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img 
                          key={j} 
                          src={photo} 
                          alt={`Concern photo ${j + 1}`}
                          className="w-20 h-20 object-cover rounded-lg"
                        />
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
        
        {/* Zone by Zone Details */}
        <div>
          <h3 className="font-semibold mb-3">Inspection Details</h3>
          
          {zoneResults.map(({ zone, items }) => (
            <div key={zone.id} className="mb-4">
              <h4 className="text-sm font-medium text-muted-foreground mb-2">{zone.name}</h4>
              <div className="border rounded-lg divide-y">
                {items.map(item => (
                  <div key={item.id} className="p-3 flex items-start gap-3">
                    {item.result?.status === 'good' && (
                      <Check className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                    )}
                    {item.result?.status === 'concern' && (
                      <AlertTriangle className="w-4 h-4 text-amber-500 mt-0.5 flex-shrink-0" />
                    )}
                    {item.result?.status === 'fail' && (
                      <XCircle className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0" />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium">{item.title}</p>
                      {item.result?.explanation && (
                        <p className="text-xs text-muted-foreground mt-1">
                          {item.result.explanation}
                        </p>
                      )}
                    </div>
                    {item.result?.photos && item.result.photos.length > 0 && (
                      <Camera className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
