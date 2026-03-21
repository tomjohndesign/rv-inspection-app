'use client';

import { useState, useRef, useEffect } from 'react';
import { useInspectionStore } from '@/lib/inspection-store';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { X, Mic, MicOff } from 'lucide-react';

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
      addItemNote(itemId, note.trim());
    }
    onClose();
  };
  
  return (
    <div className="fixed inset-0 z-50 bg-background flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 pt-safe border-b">
        <Button 
          variant="ghost" 
          size="icon"
          onClick={onClose}
          className="h-10 w-10"
        >
          <X className="w-5 h-5" />
        </Button>
        
        <span className="font-medium text-sm">Add Note</span>
        
        <div className="w-10" />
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
      
      {/* Actions */}
      <div className="p-4 pb-safe border-t flex gap-3">
        <Button
          variant={isListening ? "default" : "outline"}
          onClick={toggleListening}
          className="h-12 px-6"
          disabled={!recognitionRef.current}
        >
          {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
        </Button>
        
        <Button
          onClick={handleSave}
          className="flex-1 h-12"
        >
          Save
        </Button>
      </div>
    </div>
  );
}
