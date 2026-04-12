'use client';

import { useRouter } from 'next/navigation';
import { useChatInspectionStore } from '@/lib/chat-inspection-store';
import { getTotalItemCount, ZONES } from '@/lib/inspection-data';
import { G3970_IMAGES } from '@/lib/rv-images';
import { Terminal, ArrowRight, Images } from 'lucide-react';

export default function HomePage() {
  const router = useRouter();
  const { sessionId, results, getOverallProgress } = useChatInspectionStore();
  
  const hasActiveSession = sessionId && Object.keys(results || {}).length > 0;
  const totalItems = getTotalItemCount();
  
  const allItems = ZONES.flatMap(z => z.items.map(item => ({ id: item.id, steps: item.steps })));
  const progress = getOverallProgress(allItems);
  
  const handleStart = () => {
    router.push('/inspect');
  };

  return (
    <main className="h-[100dvh] flex flex-col bg-background">
      {/* Scrollable Content */}
      <div className="flex-1 overflow-auto px-4 py-6" style={{ paddingTop: 'max(env(safe-area-inset-top), 24px)', paddingBottom: '140px', scrollbarWidth: 'none' }}>
        {/* Hero Image */}
        <div className="relative rounded-2xl overflow-hidden mb-6 aspect-[16/9] bg-secondary">
          <img 
            src={G3970_IMAGES.exterior.tripleAxle} 
            alt="Brinkley Model G 3970"
            className="w-full h-full object-cover"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 p-4">
            <div className="flex items-center gap-2 mb-1">
              <Terminal className="w-4 h-4 text-white/70" />
              <span className="text-xs text-white/70">rv-inspect v2.0</span>
            </div>
            <h1 className="text-xl font-semibold tracking-tight text-white">G3970 Inspector</h1>
            <p className="text-sm text-white/80">2026 Brinkley Model G</p>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="border border-border rounded-xl p-4 bg-card">
            <p className="text-2xl font-semibold">{ZONES.length}</p>
            <p className="text-sm text-muted-foreground">zones</p>
          </div>
          <div className="border border-border rounded-xl p-4 bg-card">
            <p className="text-2xl font-semibold">{totalItems}</p>
            <p className="text-sm text-muted-foreground">checkpoints</p>
          </div>
        </div>

        {/* Config */}
        <div className="border border-border rounded-xl p-4 mb-4 bg-card">
          <p className="text-sm text-muted-foreground mb-2">Configuration</p>
          <div className="flex flex-wrap gap-2">
            {['Queen Master', 'Double Queens', 'MORryde IS', 'Slide Toppers', 'Double Pane', 'GEN-Y Hitch'].map((opt) => (
              <span key={opt} className="text-sm border border-border rounded-lg px-2 py-1">{opt}</span>
            ))}
          </div>
        </div>

        {/* Floorplan & Gallery */}
        <div className="grid grid-cols-2 gap-3 mb-4">
          {/* Floorplan */}
          <div className="border border-border rounded-xl overflow-hidden bg-card">
            <div className="p-3 pb-2">
              <p className="text-xs text-muted-foreground">Floorplan</p>
            </div>
            <div className="px-2 pb-2">
              <img 
                src={G3970_IMAGES.floorplan.gallery} 
                alt="G3970 Floorplan"
                className="w-full h-auto rounded-lg"
                referrerPolicy="no-referrer"
              />
            </div>
          </div>

          {/* Gallery Button */}
          <button
            onClick={() => router.push('/gallery')}
            className="border border-border rounded-xl bg-card p-3 flex flex-col items-center justify-center gap-2 hover:bg-secondary/50 transition-colors active:scale-95"
          >
            <div className="w-12 h-12 rounded-full bg-secondary flex items-center justify-center">
              <Images className="w-6 h-6 text-foreground" />
            </div>
            <div className="text-center">
              <p className="text-sm font-medium">Photo Gallery</p>
              <p className="text-xs text-muted-foreground">View all images</p>
            </div>
          </button>
        </div>

        {/* Recalls */}
        <div className="border border-border rounded-xl p-4 mb-4 bg-card">
          <p className="text-sm text-muted-foreground mb-1">Active recalls</p>
          <p className="text-sm">Solar controller, entry steps</p>
        </div>

        {/* Session Info */}
        <div className="border border-border rounded-xl p-4 mb-4 bg-card">
          <p className="text-sm text-muted-foreground mb-1">Inspector</p>
          <p className="text-sm mb-3">Tom Johnson</p>
          <p className="text-sm text-muted-foreground mb-1">Dealer</p>
          <p className="text-sm">ANL RV Sales</p>
        </div>

        {/* Active Session Progress */}
        {hasActiveSession && (
          <div className="border border-border rounded-xl p-4 mb-4 bg-card">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm text-muted-foreground">Progress</p>
              <p className="text-sm font-medium">{progress.completed}/{progress.total}</p>
            </div>
            <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
              <div 
                className="h-full bg-foreground rounded-full transition-all"
                style={{ width: `${(progress.completed / progress.total) * 100}%` }}
              />
            </div>
            {(progress.concerns > 0 || progress.failures > 0) && (
              <div className="flex gap-3 mt-2 text-sm">
                {progress.concerns > 0 && <span className="text-warning">{progress.concerns} concerns</span>}
                {progress.failures > 0 && <span className="text-destructive">{progress.failures} failures</span>}
              </div>
            )}
          </div>
        )}
        
        <p className="text-sm text-muted-foreground">
          Estimated time: 4-6 hours
        </p>
      </div>

      {/* Fixed Bottom Action */}
      <div className="flex-shrink-0 px-4 py-4 border-t border-border bg-background" style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 20px)' }}>
        <button 
          onClick={handleStart}
          className="w-full h-14 border border-border rounded-xl bg-foreground text-background font-medium flex items-center justify-center gap-2 hover:bg-foreground/90 transition-colors"
        >
          {hasActiveSession ? 'Continue' : 'Start'} inspection
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>
    </main>
  );
}
