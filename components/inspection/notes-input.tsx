'use client';

import { useState, useRef, useEffect } from 'react';
import { useInspectionStore } from '@/lib/inspection-store';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { X, Mic, MicOff } from 'lucide-react';
import { useSwipeBack } from '@/hooks/use-native-navigation';

interface NotesInputProps {
  itemId: string;
  stepIndex: number;
  onClose: () => void;
}

export function NotesInput({ itemId, stepIndex, onClose }: NotesInputProps) {
  const { stepNotes, addStepNote, getStepKey } = useInspectionStore();
  const stepKey = getStepKey(itemId, stepIndex);
  const [note, setNote] = useState('');
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  
  // Enable swipe from left edge to close
  useSwipeBack(onClose);
  
  const currentNotes = stepNotes[stepKey] || '';
  
  useEffect(() => {
    textareaRef.current?.focus();
    
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = (window as typeof window & { 
        SpeechRecognition?: typeof window.SpeechRecognition;
        webkitSpeechRecognition?: typeof window.SpeechRecognition;
      }).SpeechRecognition || (window as typeof window & { 
        webkitSpeechRecognition?: typeof window.SpeechRecognition;
      }).webkitSpeechRecognition;
      
      if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = 'en-US';
        
        recognition.onresult = (event: SpeechRecognitionEvent) => {
          let transcript = '';
          for (let i = event.resultIndex; i < event.results.length; i++) {
            transcript += event.results[i][0].transcript;
          }
          setNote(prev => {
            if (event.results[event.results.length - 1].isFinal) {
              return prev + (prev && !prev.endsWith(' ') ? ' ' : '') + transcript;
            }
            return prev;
          });
        };
        
        recognition.onerror = () => setIsListening(false);
        recognition.onend = () => setIsListening(false);
        
        recognitionRef.current = recognition;
      }
    }
    
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore errors from already-stopped recognition
      }
    };
  }, []);
  
  const toggleListening = () => {
    if (!recognitionRef.current) return;
    
    try {
      if (isListening) {
        recognitionRef.current.stop();
        setIsListening(false);
      } else {
        recognitionRef.current.start();
        setIsListening(true);
      }
    } catch {
      setIsListening(false);
    }
  };
  
  const handleSave = () => {
    if (note.trim()) {
      addStepNote(itemId, stepIndex, note.trim());
    }
    onClose();
  };
  
  return (
    <div className="fixed inset-0 z-50 bg-background flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-2 py-2 pt-safe border-b">
        <button 
          onClick={onClose}
          className="h-11 w-11 flex items-center justify-center rounded-lg active:bg-muted"
          aria-label="Close"
        >
          <X className="w-6 h-6" />
        </button>
        
        <span className="font-semibold">Add Note</span>
        
        <div className="w-11" />
      </div>
      
      {/* Existing Notes */}
      {currentNotes && (
        <div className="px-4 py-3 border-b bg-muted">
          <p className="text-xs text-muted-foreground mb-1">Previous</p>
          <p className="text-sm whitespace-pre-wrap">{currentNotes}</p>
        </div>
      )}
      
      {/* Input */}
      <div className="flex-1 p-4 flex flex-col">
        <Textarea
          ref={textareaRef}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Type or dictate your notes..."
          className="flex-1 text-base resize-none"
        />
      </div>
      
      {/* Bottom Action Bar */}
      <div className="bottom-bar px-4 py-3 flex gap-3">
        <button
          onClick={toggleListening}
          disabled={!recognitionRef.current}
          className={`h-12 px-6 rounded-lg border flex items-center justify-center active:bg-muted ${
            isListening ? 'bg-foreground text-background' : ''
          } ${!recognitionRef.current ? 'opacity-30' : ''}`}
        >
          {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
        </button>
        
        <button
          onClick={handleSave}
          className="flex-1 h-12 rounded-lg bg-foreground text-background font-medium active:opacity-90"
        >
          Save
        </button>
      </div>
    </div>
  );
}
