'use client';

import { useRouter } from 'next/navigation';
import { useChatInspectionStore } from '@/lib/chat-inspection-store';
import { getTotalItemCount, ZONES } from '@/lib/inspection-data';
import { Terminal, ArrowRight } from 'lucide-react';

export default function HomePage() {
  const router = useRouter();
  const { sessionId, results, getOverallProgress } = useChatInspectionStore();
  
  const hasActiveSession = sessionId && Object.keys(results || {}).length > 0;
  const totalItems = getTotalItemCount();
  
  // Calculate progress
  const allItems = ZONES.flatMap(z => z.items.map(item => ({ id: item.id, steps: item.steps })));
  const progress = getOverallProgress(allItems);
  
  const handleStart = () => {
    router.push('/inspect');
  };

  return (
    <main className="min-h-screen flex flex-col pt-safe bg-background">
      {/* Scrollable Content */}
      <div className="flex-1 overflow-auto native-scroll px-3 py-6" style={{ paddingBottom: '140px' }}>
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-4">
            <Terminal className="w-5 h-5" />
            <span className="text-xs text-muted-foreground">rv-inspect v2.0</span>
          </div>
          <h1 className="text-lg font-medium tracking-tight">G3970 Inspector</h1>
          <p className="text-sm text-muted-foreground">2026 Brinkley Model G</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-2 mb-4">
          <div className="border p-3">
            <p className="text-2xl font-medium">{ZONES.length}</p>
            <p className="text-xs text-muted-foreground">zones</p>
          </div>
          <div className="border p-3">
            <p className="text-2xl font-medium">{totalItems}</p>
            <p className="text-xs text-muted-foreground">checkpoints</p>
          </div>
        </div>

        {/* Config */}
        <div className="border p-3 mb-4">
          <p className="text-xs text-muted-foreground mb-2">config:</p>
          <div className="flex flex-wrap gap-1">
            {['Queen Master', 'Double Queens', 'MORryde IS', 'Slide Toppers', 'Double Pane', 'GEN-Y Hitch'].map((opt) => (
              <span key={opt} className="text-xs border px-2 py-0.5">{opt}</span>
            ))}
          </div>
        </div>

        {/* Recalls */}
        <div className="border p-3 mb-4">
          <p className="text-xs text-muted-foreground mb-1">! active recalls:</p>
          <p className="text-sm">Solar controller, entry steps</p>
        </div>

        {/* Session Info */}
        <div className="border p-3 mb-4">
          <p className="text-xs text-muted-foreground mb-1">inspector:</p>
          <p className="text-sm">Tom Johnson</p>
          <p className="text-xs text-muted-foreground mt-2 mb-1">dealer:</p>
          <p className="text-sm">ANL RV Sales</p>
        </div>

        {/* Active Session Progress */}
        {hasActiveSession && (
          <div className="border p-3 mb-4">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs text-muted-foreground">progress:</p>
              <p className="text-xs">{progress.completed}/{progress.total}</p>
            </div>
            <div className="h-1 bg-muted overflow-hidden">
              <div 
                className="h-full bg-foreground transition-all"
                style={{ width: `${(progress.completed / progress.total) * 100}%` }}
              />
            </div>
            {(progress.concerns > 0 || progress.failures > 0) && (
              <div className="flex gap-3 mt-2 text-xs">
                {progress.concerns > 0 && <span className="text-warning">{progress.concerns} concerns</span>}
                {progress.failures > 0 && <span className="text-destructive">{progress.failures} failures</span>}
              </div>
            )}
          </div>
        )}
        
        <p className="text-xs text-muted-foreground">
          est. time: 4-6 hours
        </p>
      </div>

      {/* Fixed Bottom Action Bar */}
      <div className="bottom-bar px-3 py-3">
        <button 
          onClick={handleStart}
          className="w-full h-12 border bg-foreground text-background font-medium flex items-center justify-center gap-2 active:opacity-90"
        >
          {hasActiveSession ? 'continue' : 'start'} inspection
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </main>
  );
}
