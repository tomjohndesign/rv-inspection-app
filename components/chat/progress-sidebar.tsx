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
  inline?: boolean;
}

export function ProgressSidebar({ isOpen, onClose, onJumpToItem, inline = false }: ProgressSidebarProps) {
  const router = useRouter();
  const { results, getOverallProgress } = useChatInspectionStore();
  const [expandedZones, setExpandedZones] = useState<Set<string>>(new Set());
  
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
  
  // Derive item status from step results (worst rating wins)
  const getItemStatus = (itemId: string) => {
    const itemResults = Object.values(results || {}).filter(r => r.itemId === itemId);
    if (itemResults.length === 0) return null;
    if (itemResults.some(r => r.rating === 'fail')) return 'fail';
    if (itemResults.some(r => r.rating === 'concern')) return 'concern';
    return 'good';
  };
  
  // Get zone stats
  const getZoneStats = (zone: typeof ZONES[0]) => {
    let completed = 0;
    let concerns = 0;
    let failures = 0;
    
    for (const item of zone.items) {
      const status = getItemStatus(item.id);
      if (status) {
        completed++;
        if (status === 'concern') concerns++;
        if (status === 'fail') failures++;
      }
    }
    
    return { completed, total: zone.items.length, concerns, failures };
  };
  
  const getStatusIcon = (status: string | null | undefined) => {
    switch (status) {
      case 'good':
        return <Check className="w-4 h-4 text-success" />;
      case 'concern':
        return <AlertTriangle className="w-4 h-4 text-warning" />;
      case 'fail':
        return <XCircle className="w-4 h-4 text-destructive" />;
      default:
        return <div className="w-4 h-4 border" />;
    }
  };
  
  if (!isOpen && !inline) return null;

  if (inline) {
    return (
      <div className="flex flex-col h-full w-full overflow-hidden">
        {/* Header */}
        <div className="flex items-center p-3 border-b" style={{ paddingTop: 'max(env(safe-area-inset-top), 12px)' }}>
          <h2 className="text-sm font-medium text-foreground">Inspection Progress</h2>
        </div>
        
        {/* Overall Progress */}
        <div className="p-3 border-b">
          <div className="flex items-center gap-4">
            <div className="text-3xl font-medium">{percentage}%</div>
            <div className="flex-1">
              <p className="text-xs text-muted-foreground">
                {overall.completed}/{overall.total} items
              </p>
              <div className="h-1 bg-muted mt-1 overflow-hidden">
                <div 
                  className="h-full bg-foreground transition-all"
                  style={{ width: `${percentage}%` }}
                />
              </div>
              <div className="flex gap-3 mt-1 text-xs">
                {overall.concerns > 0 && (
                  <span className="text-warning">{overall.concerns} concerns</span>
                )}
                {overall.failures > 0 && (
                  <span className="text-destructive">{overall.failures} failures</span>
                )}
              </div>
            </div>
          </div>
          
          {overall.completed > 0 && (
            <button
              onClick={() => router.push('/chat/report')}
              className="w-full mt-3 h-11 border flex items-center justify-center gap-2 text-sm active:bg-muted"
            >
              <FileText className="w-4 h-4" />
              view report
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
                  className="w-full p-3 flex items-center justify-between active:bg-muted"
                >
                  <div className="flex items-center gap-2">
                    {isExpanded ? (
                      <ChevronDown className="w-4 h-4 text-muted-foreground" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-muted-foreground" />
                    )}
                    <div className="text-left">
                      <p className="text-sm">{zone.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {zoneStats.completed}/{zoneStats.total}
                      </p>
                    </div>
                  </div>
                  
                  {hasIssues && (
                    <div className="flex gap-2 text-xs">
                      {zoneStats.concerns > 0 && (
                        <span className="text-warning">{zoneStats.concerns}</span>
                      )}
                      {zoneStats.failures > 0 && (
                        <span className="text-destructive">{zoneStats.failures}</span>
                      )}
                    </div>
                  )}
                </button>
                
                {isExpanded && (
                  <div className="px-3 pb-3">
                    {zone.items.map(item => {
                      const itemStatus = getItemStatus(item.id);
                      
                      return (
                        <button
                          key={item.id}
                          onClick={() => {
                            onJumpToItem(zone.id, item.id, item.title);
                            onClose();
                          }}
                          className="w-full p-2 flex items-center gap-2 text-left active:bg-muted"
                        >
                          {getStatusIcon(itemStatus)}
                          <span className="text-xs flex-1 truncate">{item.title}</span>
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
    );
  }

  // Overlay (mobile)
  return (
    <>
      <div 
        className="fixed inset-0 bg-black/70 z-50"
        onClick={onClose}
      />
      <div className="fixed top-0 right-0 bottom-0 w-[85%] max-w-sm bg-background z-50 flex flex-col border-l">
        {/* Header */}
        <div className="flex items-center justify-between p-3 border-b pt-safe">
          <h2 className="text-sm">progress</h2>
          <button onClick={onClose} className="h-11 w-11 flex items-center justify-center active:bg-muted">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-3 border-b">
          <div className="flex items-center gap-4">
            <div className="text-3xl font-medium">{percentage}%</div>
            <div className="flex-1">
              <p className="text-xs text-muted-foreground">{overall.completed}/{overall.total} items</p>
              <div className="h-1 bg-muted mt-1 overflow-hidden">
                <div className="h-full bg-foreground transition-all" style={{ width: `${percentage}%` }} />
              </div>
              <div className="flex gap-3 mt-1 text-xs">
                {overall.concerns > 0 && <span className="text-warning">{overall.concerns} concerns</span>}
                {overall.failures > 0 && <span className="text-destructive">{overall.failures} failures</span>}
              </div>
            </div>
          </div>
          {overall.completed > 0 && (
            <button onClick={() => router.push('/chat/report')} className="w-full mt-3 h-11 border flex items-center justify-center gap-2 text-sm active:bg-muted">
              <FileText className="w-4 h-4" />
              view report
            </button>
          )}
        </div>
        <div className="flex-1 overflow-auto">
          {ZONES.map(zone => {
            const zoneStats = getZoneStats(zone);
            const isExpanded = expandedZones.has(zone.id);
            const hasIssues = zoneStats.concerns > 0 || zoneStats.failures > 0;
            return (
              <div key={zone.id} className="border-b">
                <button onClick={() => toggleZone(zone.id)} className="w-full p-3 flex items-center justify-between active:bg-muted">
                  <div className="flex items-center gap-2">
                    {isExpanded ? <ChevronDown className="w-4 h-4 text-muted-foreground" /> : <ChevronRight className="w-4 h-4 text-muted-foreground" />}
                    <div className="text-left">
                      <p className="text-sm">{zone.name}</p>
                      <p className="text-xs text-muted-foreground">{zoneStats.completed}/{zoneStats.total}</p>
                    </div>
                  </div>
                  {hasIssues && (
                    <div className="flex gap-2 text-xs">
                      {zoneStats.concerns > 0 && <span className="text-warning">{zoneStats.concerns}</span>}
                      {zoneStats.failures > 0 && <span className="text-destructive">{zoneStats.failures}</span>}
                    </div>
                  )}
                </button>
                {isExpanded && (
                  <div className="px-3 pb-3">
                    {zone.items.map(item => (
                      <button key={item.id} onClick={() => { onJumpToItem(zone.id, item.id, item.title); onClose(); }} className="w-full p-2 flex items-center gap-2 text-left active:bg-muted">
                        {getStatusIcon(getItemStatus(item.id))}
                        <span className="text-xs flex-1 truncate">{item.title}</span>
                      </button>
                    ))}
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
