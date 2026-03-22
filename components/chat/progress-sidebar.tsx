'use client';

import { X, Check, AlertTriangle, XCircle, ChevronDown, ChevronRight, FileText } from 'lucide-react';
import { useState } from 'react';
import { useChatInspectionStore } from '@/lib/chat-inspection-store';
import { ZONES } from '@/lib/inspection-data';
import { cn } from '@/lib/utils';
import { useRouter } from 'next/navigation';

interface ProgressSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  onJumpToItem: (zoneId: string, itemId: string, itemTitle: string) => void;
}

export function ProgressSidebar({ isOpen, onClose, onJumpToItem }: ProgressSidebarProps) {
  const router = useRouter();
  const { results, getOverallProgress, getZoneProgress } = useChatInspectionStore();
  const [expandedZones, setExpandedZones] = useState<Set<string>>(new Set());
  
  // Build all items for progress calculation
  const allItems = ZONES.flatMap(z => z.items.map(item => ({ id: item.id, steps: item.steps })));
  const overall = getOverallProgress(allItems);
  const percentage = overall.total > 0 ? Math.round((overall.completed / overall.total) * 100) : 0;
  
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
  
  // Get item status from results
  const getItemStatus = (itemId: string, stepCount: number) => {
    let completed = 0;
    let concerns = 0;
    let failures = 0;
    let lastRating: 'good' | 'concern' | 'fail' | null = null;
    
    for (let i = 0; i < stepCount; i++) {
      const key = `${itemId}:${i}`;
      const result = results[key];
      if (result) {
        completed++;
        lastRating = result.rating;
        if (result.rating === 'concern') concerns++;
        if (result.rating === 'fail') failures++;
      }
    }
    
    return { completed, total: stepCount, concerns, failures, lastRating };
  };
  
  // Get zone progress
  const getZoneStats = (zone: typeof ZONES[0]) => {
    let completed = 0;
    let total = 0;
    let concerns = 0;
    let failures = 0;
    
    for (const item of zone.items) {
      const itemStatus = getItemStatus(item.id, item.steps.length);
      completed += itemStatus.completed;
      total += itemStatus.total;
      concerns += itemStatus.concerns;
      failures += itemStatus.failures;
    }
    
    return { completed, total, concerns, failures };
  };
  
  const getStatusIcon = (status: string | null | undefined) => {
    switch (status) {
      case 'good':
        return <Check className="w-4 h-4 text-green-500" />;
      case 'concern':
        return <AlertTriangle className="w-4 h-4 text-amber-500" />;
      case 'fail':
        return <XCircle className="w-4 h-4 text-red-500" />;
      default:
        return <div className="w-4 h-4 rounded-full border-2 border-muted" />;
    }
  };
  
  if (!isOpen) return null;
  
  return (
    <>
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black/50 z-50"
        onClick={onClose}
      />
      
      {/* Sidebar */}
      <div className="fixed top-0 right-0 bottom-0 w-[85%] max-w-sm bg-background z-50 flex flex-col animate-in slide-in-from-right">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b pt-safe">
          <h2 className="font-semibold">Inspection Progress</h2>
          <button
            onClick={onClose}
            className="h-11 w-11 flex items-center justify-center rounded-lg active:bg-muted"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        
        {/* Overall Progress */}
        <div className="p-4 border-b">
          <div className="flex items-center gap-4">
            <div className="relative w-20 h-20">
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
                <span className="text-lg font-semibold">{percentage}%</span>
              </div>
            </div>
            
            <div className="flex-1">
              <p className="text-sm font-medium">{overall.completed} of {overall.total} items</p>
              <div className="flex gap-3 mt-1 text-xs">
                {overall.concerns > 0 && (
                  <span className="flex items-center gap-1 text-amber-600">
                    <AlertTriangle className="w-3 h-3" />
                    {overall.concerns}
                  </span>
                )}
                {overall.failures > 0 && (
                  <span className="flex items-center gap-1 text-red-600">
                    <XCircle className="w-3 h-3" />
                    {overall.failures}
                  </span>
                )}
              </div>
            </div>
          </div>
          
          {overall.completed > 0 && (
            <button
              onClick={() => router.push('/chat/report')}
              className="w-full mt-4 h-11 rounded-lg border flex items-center justify-center gap-2 font-medium active:bg-muted"
            >
              <FileText className="w-4 h-4" />
              View Report
            </button>
          )}
        </div>
        
        {/* Zone List */}
        <div className="flex-1 overflow-auto">
          {ZONES.map(zone => {
            const zoneStats = getZoneStats(zone);
            const isExpanded = expandedZones.has(zone.id);
            const hasIssues = zoneStats.concerns > 0 || zoneStats.failures > 0;
            
            return (
              <div key={zone.id} className="border-b">
                <button
                  onClick={() => toggleZone(zone.id)}
                  className="w-full p-4 flex items-center justify-between active:bg-muted"
                >
                  <div className="flex items-center gap-3">
                    {isExpanded ? (
                      <ChevronDown className="w-4 h-4 text-muted-foreground" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-muted-foreground" />
                    )}
                    <div className="text-left">
                      <p className="font-medium text-sm">{zone.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {zoneStats.completed}/{zoneStats.total} complete
                      </p>
                    </div>
                  </div>
                  
                  {hasIssues && (
                    <div className="flex gap-2">
                      {zoneStats.concerns > 0 && (
                        <span className="text-xs text-amber-600">{zoneStats.concerns}</span>
                      )}
                      {zoneStats.failures > 0 && (
                        <span className="text-xs text-red-600">{zoneStats.failures}</span>
                      )}
                    </div>
                  )}
                </button>
                
                {isExpanded && (
                  <div className="px-4 pb-4">
                    {zone.items.map(item => {
                      const itemStatus = getItemStatus(item.id, item.steps.length);
                      const displayStatus = itemStatus.failures > 0 ? 'fail' 
                        : itemStatus.concerns > 0 ? 'concern'
                        : itemStatus.completed > 0 ? 'good'
                        : null;
                      
                      return (
                        <button
                          key={item.id}
                          onClick={() => {
                            onJumpToItem(zone.id, item.id, item.title);
                            onClose();
                          }}
                          className={cn(
                            "w-full p-3 flex items-center gap-3 rounded-lg text-left",
                            "active:bg-muted hover:bg-muted/50"
                          )}
                        >
                          {getStatusIcon(displayStatus)}
                          <span className="text-sm flex-1 truncate">{item.title}</span>
                          {itemStatus.completed > 0 && itemStatus.completed < itemStatus.total && (
                            <span className="text-xs text-muted-foreground">
                              {itemStatus.completed}/{itemStatus.total}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}
