'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useInspectionStore } from '@/lib/inspection-store';
import { getTotalItems, ZONES } from '@/lib/inspection-data';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ClipboardCheck, ArrowRight, AlertTriangle } from 'lucide-react';

export default function HomePage() {
  const router = useRouter();
  const { startInspection, sessionId, startedAt, getProgress, results } = useInspectionStore();
  
  const [inspectorName, setInspectorName] = useState('');
  const [dealershipName, setDealershipName] = useState('');
  const [vin, setVin] = useState('');
  
  const hasActiveSession = sessionId && startedAt;
  const progress = getProgress();
  const completedItems = Object.keys(results).length;
  const totalItems = getTotalItems();
  
  const handleStart = () => {
    if (!inspectorName.trim()) return;
    startInspection(inspectorName.trim(), dealershipName.trim(), vin.trim());
    router.push('/inspect');
  };
  
  const handleContinue = () => {
    router.push('/inspect');
  };
  
  const handleViewReport = () => {
    router.push('/report');
  };

  return (
    <main className="min-h-screen flex flex-col px-4 py-6 pb-safe">
      {/* Header */}
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary mb-4">
          <ClipboardCheck className="w-8 h-8 text-primary-foreground" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight">G3970 Inspector</h1>
        <p className="text-muted-foreground mt-1">2026 Brinkley Model G</p>
      </div>

      {/* Specs Card */}
      <div className="bg-card border rounded-xl p-4 mb-6">
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <span className="text-muted-foreground">Length</span>
            <p className="font-medium">45&apos; 5&quot;</p>
          </div>
          <div>
            <span className="text-muted-foreground">GVWR</span>
            <p className="font-medium">23,000 lbs</p>
          </div>
          <div>
            <span className="text-muted-foreground">Zones</span>
            <p className="font-medium">{ZONES.length} areas</p>
          </div>
          <div>
            <span className="text-muted-foreground">Items</span>
            <p className="font-medium">{totalItems} checks</p>
          </div>
        </div>
      </div>

      {/* Your Config */}
      <div className="bg-muted/50 border rounded-xl p-4 mb-6">
        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">Your Configuration</p>
        <div className="flex flex-wrap gap-2">
          <span className="text-xs bg-background px-2 py-1 rounded">Queen Master</span>
          <span className="text-xs bg-background px-2 py-1 rounded">Double Queens</span>
          <span className="text-xs bg-background px-2 py-1 rounded">MORryde IS</span>
          <span className="text-xs bg-background px-2 py-1 rounded">Slide Toppers</span>
          <span className="text-xs bg-background px-2 py-1 rounded">Double Pane</span>
          <span className="text-xs bg-background px-2 py-1 rounded">GEN-Y Hitch</span>
        </div>
      </div>

      {/* Known Issues Alert */}
      <div className="bg-warning/10 border border-warning/30 rounded-xl p-4 mb-6">
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-warning-foreground flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-medium text-sm">2 Active Recalls</p>
            <p className="text-xs text-muted-foreground mt-1">
              Solar controller (25V042000) and entry steps (REC-2502) - included in checklist
            </p>
          </div>
        </div>
      </div>

      {/* Active Session */}
      {hasActiveSession && (
        <div className="bg-success/10 border border-success/30 rounded-xl p-4 mb-6">
          <p className="font-medium text-sm">Inspection in Progress</p>
          <p className="text-xs text-muted-foreground mt-1">
            {completedItems} of {totalItems} items rated
            {progress.concern > 0 && ` • ${progress.concern} concerns`}
            {progress.fail > 0 && ` • ${progress.fail} failures`}
          </p>
          <div className="flex gap-2 mt-3">
            <Button 
              onClick={handleContinue}
              className="flex-1 h-12 touch-target"
            >
              Continue
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
            {completedItems > 0 && (
              <Button 
                variant="outline"
                onClick={handleViewReport}
                className="h-12 touch-target px-4"
              >
                Report
              </Button>
            )}
          </div>
        </div>
      )}

      {/* New Inspection Form */}
      {!hasActiveSession && (
        <div className="flex-1 flex flex-col">
          <p className="text-sm font-medium mb-3">Start New Inspection</p>
          
          <div className="space-y-3 mb-6">
            <Input
              placeholder="Your name"
              value={inspectorName}
              onChange={(e) => setInspectorName(e.target.value)}
              className="h-12 text-base"
            />
            <Input
              placeholder="Dealership (optional)"
              value={dealershipName}
              onChange={(e) => setDealershipName(e.target.value)}
              className="h-12 text-base"
            />
            <Input
              placeholder="VIN (optional)"
              value={vin}
              onChange={(e) => setVin(e.target.value)}
              className="h-12 text-base font-mono"
              maxLength={17}
            />
          </div>
          
          <Button 
            onClick={handleStart}
            disabled={!inspectorName.trim()}
            className="h-14 text-lg touch-target"
          >
            Start Inspection
            <ArrowRight className="w-5 h-5 ml-2" />
          </Button>
        </div>
      )}

      {/* Footer */}
      <div className="mt-auto pt-6 text-center">
        <p className="text-xs text-muted-foreground">
          Estimated time: 4-6 hours
        </p>
      </div>
    </main>
  );
}
