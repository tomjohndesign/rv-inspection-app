'use client';

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { 
  ChevronLeft, 
  ChevronRight, 
  Check, 
  AlertTriangle, 
  X,
  MapPin,
  Info,
  AlertCircle,
  Camera,
  Menu
} from 'lucide-react';
import {
  getInitialPosition,
  getStepAtPosition,
  getNextPosition,
  getPreviousPosition,
  positionToString,
  stringToPosition,
  getAllZones,
  type StepPosition,
  type CurrentStepData,
} from '@/lib/step-navigator';
import { useChatInspectionStore, type Rating } from '@/lib/chat-inspection-store';
import Link from 'next/link';

type InputMode = 'none' | 'concern' | 'fail';

export default function InspectPage() {
  const [position, setPosition] = useState<StepPosition>(getInitialPosition());
  const [stepData, setStepData] = useState<CurrentStepData | null>(null);
  const [inputMode, setInputMode] = useState<InputMode>('none');
  const [explanation, setExplanation] = useState('');
  const [showZoneNav, setShowZoneNav] = useState(false);

  const { 
    sessionId, 
    startSession, 
    confirmRating, 
    getResult,
    results 
  } = useChatInspectionStore();

  // Load step data when position changes
  useEffect(() => {
    const data = getStepAtPosition(position);
    setStepData(data);
    setInputMode('none');
    setExplanation('');
  }, [position]);

  // Initialize session if needed
  useEffect(() => {
    if (!sessionId) {
      startSession();
    }
  }, [sessionId, startSession]);

  // Save position to localStorage
  useEffect(() => {
    localStorage.setItem('inspection-position', positionToString(position));
  }, [position]);

  // Restore position from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem('inspection-position');
    if (saved) {
      const restored = stringToPosition(saved);
      if (restored) setPosition(restored);
    }
  }, []);

  const handlePass = useCallback(() => {
    if (!stepData) return;
    confirmRating(stepData.item.id, stepData.position.stepIndex, 'good');
    
    // Auto-advance to next step
    const next = getNextPosition(position);
    if (next) {
      setPosition(next);
    }
  }, [stepData, position, confirmRating]);

  const handleConcern = useCallback(() => {
    setInputMode('concern');
  }, []);

  const handleFail = useCallback(() => {
    setInputMode('fail');
  }, []);

  const handleSubmitExplanation = useCallback(() => {
    if (!stepData) return;
    const rating: Rating = inputMode === 'concern' ? 'concern' : 'fail';
    confirmRating(stepData.item.id, stepData.position.stepIndex, rating, explanation);
    
    // Advance to next step
    const next = getNextPosition(position);
    if (next) {
      setPosition(next);
    }
    setInputMode('none');
    setExplanation('');
  }, [stepData, inputMode, explanation, position, confirmRating]);

  const handlePrevious = useCallback(() => {
    const prev = getPreviousPosition(position);
    if (prev) setPosition(prev);
  }, [position]);

  const handleNext = useCallback(() => {
    const next = getNextPosition(position);
    if (next) setPosition(next);
  }, [position]);

  const navigateToZone = useCallback((zoneIndex: number) => {
    setPosition({ zoneIndex, itemIndex: 0, stepIndex: 0 });
    setShowZoneNav(false);
  }, []);

  // Get current step result if exists
  const currentResult = stepData ? getResult(stepData.item.id, stepData.position.stepIndex) : undefined;

  if (!stepData) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-foreground">Loading inspection data...</p>
      </div>
    );
  }

  const zones = getAllZones();

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="border-b border-border bg-card px-4 py-3 flex items-center justify-between">
        <button 
          onClick={() => setShowZoneNav(!showZoneNav)}
          className="flex items-center gap-2 text-foreground"
        >
          <Menu className="w-5 h-5" />
          <span className="text-sm font-medium">{stepData.zone.shortName}</span>
        </button>
        
        <div className="text-center">
          <p className="text-xs text-muted-foreground">
            Step {stepData.currentStepOverall} of {stepData.totalStepsOverall}
          </p>
        </div>

        <Link 
          href="/chat" 
          className="text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          Chat
        </Link>
      </header>

      {/* Zone Navigation Dropdown */}
      {showZoneNav && (
        <div className="border-b border-border bg-card px-4 py-2 max-h-64 overflow-y-auto">
          {zones.map((zone, idx) => (
            <button
              key={zone.id}
              onClick={() => navigateToZone(idx)}
              className={`w-full text-left px-3 py-2 text-sm hover:bg-secondary transition-colors ${
                idx === position.zoneIndex ? 'bg-secondary text-foreground' : 'text-muted-foreground'
              }`}
            >
              {zone.name}
            </button>
          ))}
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto px-4 py-6 pb-64 md:pb-48">
        {/* Zone / Item Breadcrumb */}
        <div className="mb-2">
          <p className="text-xs text-muted-foreground uppercase tracking-wider">
            {stepData.zone.name}
          </p>
        </div>

        {/* Item Title */}
        <h1 className="text-xl font-semibold text-foreground mb-1">
          {stepData.item.title}
        </h1>

        {/* Step Progress in Item */}
        <p className="text-sm text-muted-foreground mb-4">
          Step {stepData.stepNumber} of {stepData.totalStepsInItem}
        </p>

        {/* Current Result Badge */}
        {currentResult && (
          <div className={`inline-flex items-center gap-2 px-3 py-1 mb-4 text-sm ${
            currentResult.rating === 'good' 
              ? 'bg-success/20 text-success' 
              : currentResult.rating === 'concern'
              ? 'bg-warning/20 text-warning'
              : 'bg-destructive/20 text-destructive'
          }`}>
            {currentResult.rating === 'good' && <Check className="w-4 h-4" />}
            {currentResult.rating === 'concern' && <AlertTriangle className="w-4 h-4" />}
            {currentResult.rating === 'fail' && <X className="w-4 h-4" />}
            <span className="capitalize">{currentResult.rating}</span>
            {currentResult.explanation && (
              <span className="text-xs opacity-75">- {currentResult.explanation}</span>
            )}
          </div>
        )}

        {/* Location */}
        <div className="flex items-start gap-3 mb-6 p-3 bg-secondary/50">
          <MapPin className="w-4 h-4 text-muted-foreground mt-0.5 flex-shrink-0" />
          <p className="text-sm text-foreground">{stepData.item.location}</p>
        </div>

        {/* Instruction */}
        <div className="mb-6">
          <h2 className="text-base font-medium text-foreground mb-2">
            {stepData.step.instruction}
          </h2>
          {stepData.step.details && (
            <p className="text-sm text-muted-foreground leading-relaxed">
              {stepData.step.details}
            </p>
          )}
        </div>

        {/* Expected Result */}
        {stepData.step.expectedResult && (
          <div className="flex items-start gap-3 mb-6 p-3 bg-success/10 border border-success/20">
            <Info className="w-4 h-4 text-success mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-xs text-success uppercase tracking-wider mb-1">Expected Result</p>
              <p className="text-sm text-foreground">{stepData.step.expectedResult}</p>
            </div>
          </div>
        )}

        {/* Warning Note */}
        {stepData.step.warningNote && (
          <div className="flex items-start gap-3 mb-6 p-3 bg-warning/10 border border-warning/20">
            <AlertCircle className="w-4 h-4 text-warning mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-xs text-warning uppercase tracking-wider mb-1">Warning</p>
              <p className="text-sm text-foreground">{stepData.step.warningNote}</p>
            </div>
          </div>
        )}

        {/* Known Issue */}
        {stepData.item.knownIssue && stepData.position.stepIndex === 0 && (
          <div className="flex items-start gap-3 mb-6 p-3 bg-destructive/10 border border-destructive/20">
            <AlertTriangle className="w-4 h-4 text-destructive mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-xs text-destructive uppercase tracking-wider mb-1">Known Issue</p>
              <p className="text-sm text-foreground">{stepData.item.knownIssue}</p>
            </div>
          </div>
        )}

        {/* Manufacturer Note */}
        {stepData.item.manufacturerNote && stepData.position.stepIndex === 0 && (
          <div className="flex items-start gap-3 mb-6 p-3 bg-card border border-border">
            <Info className="w-4 h-4 text-muted-foreground mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Manufacturer Note</p>
              <p className="text-sm text-foreground">{stepData.item.manufacturerNote}</p>
            </div>
          </div>
        )}
      </main>

      {/* Bottom Action Area */}
      <div className="fixed bottom-0 left-0 right-0 bg-background border-t border-border pb-safe mb-4 md:mb-0">
        {inputMode === 'none' ? (
          <div className="p-4">
            {/* Rating Buttons */}
            <div className="flex gap-3 mb-4">
              <Button
                onClick={handlePass}
                className="flex-1 h-14 bg-success hover:bg-success/90 text-success-foreground font-medium"
              >
                <Check className="w-5 h-5 mr-2" />
                Pass
              </Button>
              <Button
                onClick={handleConcern}
                variant="outline"
                className="flex-1 h-14 border-warning text-warning hover:bg-warning/10 font-medium"
              >
                <AlertTriangle className="w-5 h-5 mr-2" />
                Concern
              </Button>
              <Button
                onClick={handleFail}
                variant="outline"
                className="flex-1 h-14 border-destructive text-destructive hover:bg-destructive/10 font-medium"
              >
                <X className="w-5 h-5 mr-2" />
                Fail
              </Button>
            </div>

            {/* Navigation */}
            <div className="flex items-center justify-between">
              <Button
                onClick={handlePrevious}
                variant="ghost"
                disabled={stepData.isFirstStep}
                className="text-muted-foreground"
              >
                <ChevronLeft className="w-4 h-4 mr-1" />
                Previous
              </Button>
              
              <Button
                variant="ghost"
                className="text-muted-foreground"
              >
                <Camera className="w-4 h-4 mr-1" />
                Photo
              </Button>

              <Button
                onClick={handleNext}
                variant="ghost"
                disabled={stepData.isLastStep}
                className="text-muted-foreground"
              >
                Next
                <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
          </div>
        ) : (
          <div className="p-4">
            {/* Explanation Input */}
            <div className="mb-3">
              <p className={`text-sm font-medium mb-2 ${
                inputMode === 'concern' ? 'text-warning' : 'text-destructive'
              }`}>
                {inputMode === 'concern' 
                  ? 'Describe the concern:' 
                  : 'Describe what failed:'}
              </p>
              <Textarea
                value={explanation}
                onChange={(e) => setExplanation(e.target.value)}
                placeholder={inputMode === 'concern' 
                  ? 'What did you notice? Any issues to flag...'
                  : 'What is wrong? Be specific about the failure...'}
                className="min-h-24 bg-input border-border text-foreground placeholder:text-muted-foreground"
                autoFocus
              />
            </div>

            <div className="flex gap-3">
              <Button
                onClick={() => setInputMode('none')}
                variant="ghost"
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                onClick={handleSubmitExplanation}
                className={`flex-1 ${
                  inputMode === 'concern' 
                    ? 'bg-warning hover:bg-warning/90 text-warning-foreground' 
                    : 'bg-destructive hover:bg-destructive/90 text-destructive-foreground'
                }`}
              >
                {inputMode === 'concern' ? 'Save Concern' : 'Save Failure'}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
