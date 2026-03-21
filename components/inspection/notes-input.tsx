'use client';

import { useState, useRef, useEffect } from 'react';
import { useInspectionStore } from '@/lib/inspection-store';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { X, Mic, MicOff, Save } from 'lucide-react';

interface NotesInputProps {
  itemId: string;
  onClose: () => void;
}

export function NotesInput({ itemId, onClose }: NotesInputProps) {
  const { results, addItemNote } = useInspectionStore();
  const [note, setNote] = useState('');
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  
  const currentNotes = results[itemId]?.notes || '';
  
  useEffect(() => {
    // Focus textarea on mount
    textareaRef.current?.focus();
    
    // Initialize speech recognition if available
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
            // If this is a final result, append with proper spacing
            if (event.results[event.results.length - 1].isFinal) {
              return prev + (prev && !prev.endsWith(' ') ? ' ' : '') + transcript;
            }
            return prev;
          });
        };
        
        recognition.onerror = () => {
          setIsListening(false);
        };
        
        recognition.onend = () => {
          setIsListening(false);
        };
        
        recognitionRef.current = recognition;
      }
    }
    
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, []);
  
  const toggleListening = () => {
    if (!recognitionRef.current) return;
    
    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      recognitionRef.current.start();
      setIsListening(true);
    }
  };
  
  const handleSave = () => {
    if (note.trim()) {
      addItemNote(itemId, note.trim());
    }
    onClose();
  };
  
  return (
    <div className="fixed inset-0 z-50 bg-background flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-4 pt-safe border-b">
        <Button 
          variant="ghost" 
          size="icon"
          onClick={onClose}
          className="touch-target"
        >
          <X className="w-6 h-6" />
        </Button>
        
        <span className="font-medium">Add Note</span>
        
        <Button 
          variant="ghost" 
          size="icon"
          onClick={handleSave}
          className="touch-target"
        >
          <Save className="w-5 h-5" />
        </Button>
      </div>
      
      {/* Existing Notes */}
      {currentNotes && (
        <div className="px-4 py-3 bg-muted/30 border-b">
          <p className="text-xs font-medium text-muted-foreground mb-1">Previous Notes</p>
          <p className="text-sm whitespace-pre-wrap">{currentNotes}</p>
        </div>
      )}
      
      {/* Input */}
      <div className="flex-1 p-4 flex flex-col">
        <Textarea
          ref={textareaRef}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Type your notes here or use voice dictation..."
          className="flex-1 text-base resize-none"
        />
      </div>
      
      {/* Voice & Save */}
      <div className="p-4 pb-safe border-t flex gap-3">
        <Button
          variant={isListening ? "destructive" : "outline"}
          onClick={toggleListening}
          className="h-14 touch-target px-6"
          disabled={!recognitionRef.current}
        >
          {isListening ? (
            <>
              <MicOff className="w-5 h-5 mr-2" />
              Stop
            </>
          ) : (
            <>
              <Mic className="w-5 h-5 mr-2" />
              Dictate
            </>
          )}
        </Button>
        
        <Button
          onClick={handleSave}
          className="flex-1 h-14 touch-target"
        >
          Save Note
        </Button>
      </div>
    </div>
  );
}
