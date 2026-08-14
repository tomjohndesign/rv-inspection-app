'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { Menu, Send, Mic, MicOff, ArrowLeft, RefreshCw, AlertCircle, Loader2, Camera, Check, AlertTriangle, X, ChevronRight } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import { useChatInspectionStore } from '@/lib/chat-inspection-store';
import { ZONES } from '@/lib/inspection-data';
import { ProgressSidebar } from '@/components/chat/progress-sidebar';

// Constants
const REQUEST_TIMEOUT = 30000;
const MAX_MESSAGE_LENGTH = 2000;
const MAX_RETRIES = 2;

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  status?: 'sending' | 'streaming' | 'complete' | 'error';
  error?: string;
  parsedUI?: ParsedUI;
}

interface ParsedUI {
  type: string;
  props: Record<string, unknown>;
  children?: ParsedUI[];
}

// Sanitize user input
function sanitizeInput(input: string): string {
  let sanitized = input
    .replace(/system\s*:/gi, '')
    .replace(/assistant\s*:/gi, '')
    .replace(/\[INST\]/gi, '')
    .replace(/\[\/INST\]/gi, '')
    .replace(/<<SYS>>/gi, '')
    .replace(/<<\/SYS>>/gi, '')
    .replace(/```json/gi, '')
    .replace(/```/g, '')
    .replace(/([!@#$%^&*()_+=\[\]{}|\\:";'<>?,./~`-])\1{4,}/g, '$1$1$1');
  
  if (sanitized.length > MAX_MESSAGE_LENGTH) {
    sanitized = sanitized.substring(0, MAX_MESSAGE_LENGTH);
  }
  
  return sanitized.trim();
}

// Parse SpecStream JSONL into UI tree
function parseSpecStream(content: string): ParsedUI | null {
  try {
    const lines = content.trim().split('\n').filter(l => l.trim());
    const elements: Record<string, { type: string; props: Record<string, unknown> }> = {};
    let rootId = '';
    
    for (const line of lines) {
      const patch = JSON.parse(line);
      if (patch.path === '/root') {
        rootId = patch.value;
      } else if (patch.path.startsWith('/elements/')) {
        const elementId = patch.path.replace('/elements/', '');
        elements[elementId] = patch.value;
      }
    }
    
    const buildTree = (id: string): ParsedUI | null => {
      const el = elements[id];
      if (!el) return null;
      
      // Children can be in props.children (as array of element IDs)
      const childIds = el.props.children as string[] | undefined;
      const { children: _, ...propsWithoutChildren } = el.props;
      
      return {
        type: el.type,
        props: propsWithoutChildren,
        children: childIds?.map(childId => buildTree(childId)).filter(Boolean) as ParsedUI[],
      };
    };
    
    if (rootId && elements[rootId]) {
      return buildTree(rootId);
    }
  } catch {
    // Parse failed
  }
  return null;
}

export default function InspectionChatPage() {
  const router = useRouter();
  const scrollRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  
  const [inputValue, setInputValue] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [showSidebar, setShowSidebar] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingContent, setStreamingContent] = useState('');
  const [inputError, setInputError] = useState<string | null>(null);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  
  // Camera state
  const [showCamera, setShowCamera] = useState(false);
  const [cameraContext, setCameraContext] = useState<{ prompt: string; area: string; itemId: string } | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  
  const { 
    sessionId,
    startSession, 
    getOverallProgress,
    setCurrentContext,
    addPhoto,
    confirmRating,
  } = useChatInspectionStore();
  
  const allItems = ZONES.flatMap(z => z.items.map(item => ({ id: item.id, steps: item.steps })));
  const progress = getOverallProgress(allItems);
  
  const generateId = () => `msg-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  
  useEffect(() => {
    if (!sessionId) {
      startSession();
    }
  }, [sessionId, startSession]);
  
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, streamingContent]);
  
  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      stopCamera();
    };
  }, []);
  
  // Camera functions
  const startCamera = async (context: { prompt: string; area: string; itemId: string }) => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } }
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraContext(context);
      setShowCamera(true);
    } catch (err) {
      console.error('Camera error:', err);
      setInputError('Could not access camera');
    }
  };

  const capturePhoto = () => {
    if (!videoRef.current) return;
    
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(videoRef.current, 0, 0);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
      setPreview(dataUrl);
      stopCamera();
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
  };

  const submitPhoto = () => {
    if (preview && cameraContext) {
      addPhoto(cameraContext.itemId, preview);
      
      // Send message with photo context
      const photoMessage = `[Photo taken of ${cameraContext.area}]`;
      sendToAPI(photoMessage, messages);
      
      setShowCamera(false);
      setPreview(null);
      setCameraContext(null);
    }
  };

  const cancelCamera = () => {
    stopCamera();
    setShowCamera(false);
    setPreview(null);
    setCameraContext(null);
  };
  
  // API call
  const sendToAPI = useCallback(async (
    userMessage: string, 
    conversationHistory: Message[],
    retryCount = 0
  ): Promise<void> => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = new AbortController();
    
    const timeoutId = setTimeout(() => {
      abortControllerRef.current?.abort();
    }, REQUEST_TIMEOUT);
    
    try {
      setIsStreaming(true);
      setStreamingContent('');
      setConnectionError(null);
      
      const response = await fetch('/api/inspection-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [
            ...conversationHistory
              .filter(m => m.status === 'complete')
              .map(m => ({ role: m.role, content: m.content })),
            { role: 'user', content: userMessage }
          ]
        }),
        signal: abortControllerRef.current.signal,
      });
      
      clearTimeout(timeoutId);
      
      if (!response.ok) {
        throw new Error(`Server error: ${response.status}`);
      }
      
      if (!response.body) {
        throw new Error('No response body');
      }
      
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let fullContent = '';
      
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        
        const chunk = decoder.decode(value, { stream: true });
        fullContent += chunk;
        setStreamingContent(fullContent);
      }
      
      const assistantMessage: Message = {
        id: generateId(),
        role: 'assistant',
        content: fullContent,
        timestamp: Date.now(),
        status: 'complete',
        parsedUI: parseSpecStream(fullContent),
      };
      
      setMessages(prev => [...prev, assistantMessage]);
      setStreamingContent('');
      
    } catch (error) {
      clearTimeout(timeoutId);
      
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      const isAborted = error instanceof Error && error.name === 'AbortError';
      
      if (isAborted && retryCount < MAX_RETRIES) {
        setConnectionError(`Request timed out. Retrying... (${retryCount + 1}/${MAX_RETRIES})`);
        await sendToAPI(userMessage, conversationHistory, retryCount + 1);
        return;
      }
      
      setMessages(prev => {
        const updated = [...prev];
        const lastUserIdx = updated.findLastIndex(m => m.role === 'user');
        if (lastUserIdx !== -1) {
          updated[lastUserIdx] = {
            ...updated[lastUserIdx],
            status: 'error',
            error: errorMessage,
          };
        }
        return updated;
      });
      
      setConnectionError(`Failed to get response: ${errorMessage}`);
      
    } finally {
      setIsStreaming(false);
    }
  }, []);
  
  const handleSend = useCallback(() => {
    setInputError(null);
    
    const sanitized = sanitizeInput(inputValue);
    if (!sanitized || sanitized.length < 2) {
      setInputError('Message too short');
      return;
    }
    
    if (isStreaming) {
      setInputError('Please wait for the current response');
      return;
    }
    
    const userMessage: Message = {
      id: generateId(),
      role: 'user',
      content: sanitized,
      timestamp: Date.now(),
      status: 'complete',
    };
    
    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    sendToAPI(sanitized, messages);
  }, [inputValue, isStreaming, messages, sendToAPI]);
  
  const handleRetry = useCallback((messageId: string) => {
    const messageToRetry = messages.find(m => m.id === messageId);
    if (!messageToRetry || messageToRetry.role !== 'user') return;
    
    setMessages(prev => prev.filter(m => m.id !== messageId));
    
    const retryMessage: Message = {
      ...messageToRetry,
      id: generateId(),
      timestamp: Date.now(),
      status: 'complete',
      error: undefined,
    };
    
    setMessages(prev => [...prev, retryMessage]);
    sendToAPI(retryMessage.content, messages.filter(m => m.id !== messageId));
  }, [messages, sendToAPI]);
  
  const handleCancel = useCallback(() => {
    abortControllerRef.current?.abort();
    setIsStreaming(false);
    setStreamingContent('');
  }, []);
  
  // Send initial greeting
  useEffect(() => {
    if (sessionId && messages.length === 0) {
      const initialMessage = "I'm ready to start the pre-delivery inspection of my 2026 Brinkley G3970. Where should we begin?";
      
      const userMsg: Message = {
        id: generateId(),
        role: 'user',
        content: initialMessage,
        timestamp: Date.now(),
        status: 'complete',
      };
      
      setMessages([userMsg]);
      sendToAPI(initialMessage, []);
    }
  }, [sessionId, messages.length, sendToAPI]);
  
  // Handle rating selection
  const handleRating = useCallback((itemId: string, rating: 'good' | 'concern' | 'fail') => {
    if (isStreaming) return; // Prevent clicks while streaming
    
    // Store the rating (using step 0 as default for item-level ratings)
    confirmRating(itemId, 0, rating);
    
    // Create user message for this rating
    const ratingText = rating === 'good' 
      ? `[Marked as GOOD] The ${itemId} looks good, no issues found.`
      : rating === 'concern'
        ? `[Marked as CONCERN] I have a concern about ${itemId}.`
        : `[Marked as FAIL] There is a problem with ${itemId}.`;
    
    const userMessage: Message = {
      id: generateId(),
      role: 'user',
      content: ratingText,
      timestamp: Date.now(),
      status: 'complete',
    };
    
    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    
    // For good, immediately continue. For concern/fail, AI will ask for details
    sendToAPI(ratingText, messages);
  }, [isStreaming, messages, sendToAPI, confirmRating]);
  
  // Render parsed UI element
  const renderUIElement = (ui: ParsedUI, key: string): React.ReactNode => {
    switch (ui.type) {
      case 'Stack':
        return (
          <div key={key} className={cn(
            "flex",
            ui.props.direction === 'row' ? 'flex-row' : 'flex-col',
            ui.props.gap === 'sm' && 'gap-1',
            ui.props.gap === 'md' && 'gap-2',
            ui.props.gap === 'lg' && 'gap-4',
          )}>
            {ui.children?.map((child, i) => renderUIElement(child, `${key}-${i}`))}
          </div>
        );
        
      case 'Heading':
        return (
          <p key={key} className="text-sm font-medium">
            {ui.props.text as string}
          </p>
        );
        
      case 'Text':
        return <p key={key} className="text-sm text-muted-foreground">{ui.props.text as string}</p>;
        
      case 'PhotoRequest':
        return (
          <div key={key} className="border p-3 mt-2">
            <div className="flex items-start gap-3 mb-3">
              <Camera className="w-4 h-4 mt-0.5 text-muted-foreground" />
              <div>
                <p className="text-sm">{ui.props.prompt as string}</p>
                <p className="text-xs text-muted-foreground">{ui.props.area as string}</p>
              </div>
            </div>
            {(ui.props.tips as string[])?.length > 0 && (
              <ul className="text-xs text-muted-foreground mb-3 space-y-0.5">
                {(ui.props.tips as string[]).map((tip, i) => (
                  <li key={i}>- {tip}</li>
                ))}
              </ul>
            )}
            <button
              onClick={() => startCamera({
                prompt: ui.props.prompt as string,
                area: ui.props.area as string,
                itemId: (ui.props.itemId as string) || 'unknown',
              })}
              className="w-full h-11 border bg-foreground text-background text-sm font-medium flex items-center justify-center gap-2 active:opacity-90"
            >
              <Camera className="w-4 h-4" />
              take photo
            </button>
          </div>
        );
        
      case 'RatingButtons':
        const ratingItemId = (ui.props.itemId as string) || 'unknown';
        return (
          <div key={key} className="mt-3 border p-3">
            <p className="text-sm mb-2">{ui.props.question as string}</p>
            {ui.props.stepDescription && (
              <p className="text-xs text-muted-foreground mb-3">Expected: {ui.props.stepDescription as string}</p>
            )}
            <div className="flex gap-2">
              <button
                onClick={() => handleRating(ratingItemId, 'good')}
                disabled={isStreaming}
                className={cn(
                  "flex-1 h-12 border-2 flex items-center justify-center gap-2 text-sm font-medium transition-colors",
                  isStreaming ? "opacity-50 cursor-not-allowed" : "hover:bg-green-500/20 hover:border-green-500 active:bg-green-500 active:text-background"
                )}
              >
                <Check className="w-4 h-4" />
                good
              </button>
              <button
                onClick={() => handleRating(ratingItemId, 'concern')}
                disabled={isStreaming}
                className={cn(
                  "flex-1 h-12 border-2 flex items-center justify-center gap-2 text-sm font-medium transition-colors",
                  isStreaming ? "opacity-50 cursor-not-allowed" : "hover:bg-amber-500/20 hover:border-amber-500 active:bg-amber-500 active:text-background"
                )}
              >
                <AlertTriangle className="w-4 h-4" />
                concern
              </button>
              <button
                onClick={() => handleRating(ratingItemId, 'fail')}
                disabled={isStreaming}
                className={cn(
                  "flex-1 h-12 border-2 flex items-center justify-center gap-2 text-sm font-medium transition-colors",
                  isStreaming ? "opacity-50 cursor-not-allowed" : "hover:bg-red-500/20 hover:border-red-500 active:bg-red-500 active:text-background"
                )}
              >
                <X className="w-4 h-4" />
                fail
              </button>
            </div>
          </div>
        );
        
      case 'ExplanationRequest':
        return (
          <div key={key} className="border p-3 mt-3">
            <p className="text-sm mb-2">{ui.props.prompt as string}</p>
            <p className="text-xs text-muted-foreground mb-3">
              {ui.props.rating === 'fail' 
                ? 'Please describe the issue so we can document it for the dealer.' 
                : 'Please describe what you observed.'}
            </p>
            <p className="text-xs text-muted-foreground">Type your response in the input below or use voice.</p>
          </div>
        );
        
      case 'PhotoAnalysis':
        return (
          <div key={key} className="border p-3 mt-3">
            <p className="text-sm mb-2">{ui.props.analysis as string}</p>
            {(ui.props.suggestions as string[])?.length > 0 && (
              <div className="mt-2">
                <p className="text-xs text-muted-foreground mb-1">Things to check:</p>
                <ul className="text-xs text-muted-foreground space-y-0.5">
                  {(ui.props.suggestions as string[]).map((s, i) => (
                    <li key={i}>- {s}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        );
        
      case 'NavigationSuggestion':
        return (
          <div key={key} className="border p-3 mt-3">
            {ui.props.message && (
              <p className="text-xs text-muted-foreground mb-2">{ui.props.message as string}</p>
            )}
            <div className="space-y-1">
              {(ui.props.suggestions as Array<{ zoneId: string; zoneName: string; itemId: string; itemTitle: string }>)?.map((s, i) => (
                <button
                  key={i}
                  onClick={() => {
                    setCurrentContext(s.itemId, null);
                    sendToAPI(`Let's inspect ${s.itemTitle}`, messages);
                  }}
                  className="w-full p-2 border flex items-center justify-between text-sm active:bg-muted"
                >
                  <div className="text-left">
                    <p>{s.itemTitle}</p>
                    <p className="text-xs text-muted-foreground">{s.zoneName}</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-muted-foreground" />
                </button>
              ))}
            </div>
          </div>
        );
        
      case 'ProgressOverview':
        const pct = Math.round(((ui.props.completedItems as number) / (ui.props.totalItems as number)) * 100);
        return (
          <div key={key} className="border p-3 mt-2">
            {ui.props.message && <p className="text-sm mb-2">{ui.props.message as string}</p>}
            <div className="flex items-center gap-3">
              <div className="text-2xl font-medium">{pct}%</div>
              <div className="flex-1">
                <p className="text-xs text-muted-foreground">
                  {ui.props.completedItems as number}/{ui.props.totalItems as number} items
                </p>
                <div className="flex gap-2 mt-1 text-xs">
                  {(ui.props.concernCount as number) > 0 && (
                    <span className="text-warning">{ui.props.concernCount as number} concerns</span>
                  )}
                  {(ui.props.failCount as number) > 0 && (
                    <span className="text-destructive">{ui.props.failCount as number} failures</span>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
        
      default:
        if (ui.children) {
          return <div key={key}>{ui.children.map((child, i) => renderUIElement(child, `${key}-${i}`))}</div>;
        }
        return null;
    }
  };
  
  // Render assistant content
  const renderAssistantContent = (content: string, parsedUI?: ParsedUI | null) => {
    if (parsedUI) {
      return renderUIElement(parsedUI, 'root');
    }
    
    // Try to parse if not already parsed
    const parsed = parseSpecStream(content);
    if (parsed) {
      return renderUIElement(parsed, 'root');
    }
    
    // Fallback to plain text
    return <p className="text-sm whitespace-pre-wrap">{content}</p>;
  };
  
  // Camera UI
  if (showCamera) {
    return (
      <div className="fixed inset-0 bg-background z-50 flex flex-col">
        {preview ? (
          <>
            <img src={preview} alt="Preview" className="flex-1 object-cover" />
            <div className="p-3 flex gap-2">
              <button
                onClick={() => { setPreview(null); startCamera(cameraContext!); }}
                className="flex-1 h-11 border text-sm font-medium"
              >
                retake
              </button>
              <button
                onClick={submitPhoto}
                className="flex-1 h-11 border bg-foreground text-background text-sm font-medium"
              >
                use photo
              </button>
            </div>
          </>
        ) : (
          <>
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="flex-1 object-cover bg-black"
            />
            <div className="absolute inset-x-0 bottom-0 p-4 flex justify-center items-center gap-4">
              <button
                onClick={cancelCamera}
                className="h-11 px-4 bg-background/80 border text-sm"
              >
                cancel
              </button>
              <button
                onClick={capturePhoto}
                className="h-16 w-16 border-4 border-foreground bg-background flex items-center justify-center"
              >
                <div className="h-12 w-12 bg-foreground" />
              </button>
              <div className="w-20" /> {/* Spacer */}
            </div>
          </>
        )}
      </div>
    );
  }
  
  return (
    <div className="flex h-[100dvh] bg-background">
      {/* Main column */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">

      {/* Header */}
      <header className="flex-shrink-0 border-b">
        <div className="flex items-center justify-between h-12 px-3">
          <button 
            onClick={() => router.push('/')}
            className="h-11 w-11 -ml-2 flex items-center justify-center active:bg-muted"
            aria-label="Go back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          
          <div className="flex-1 text-center">
            <p className="text-sm">rv-inspect</p>
            <p className="text-xs text-muted-foreground">
              {progress.completed}/{progress.total}
            </p>
          </div>
          
          <button 
            onClick={() => setShowSidebar(true)}
            className="h-11 w-11 -mr-2 flex items-center justify-center active:bg-muted"
            aria-label="Open menu"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>
      </header>
      
      {/* Connection Error Banner */}
      {connectionError && (
        <div className="flex-shrink-0 bg-destructive/20 border-b border-destructive px-3 py-2">
          <div className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-destructive flex-shrink-0 mt-0.5" />
            <p className="text-xs text-destructive flex-1">{connectionError}</p>
            <button 
              onClick={() => setConnectionError(null)}
              className="text-xs text-destructive underline"
            >
              dismiss
            </button>
          </div>
        </div>
      )}
      
      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-3 py-3 space-y-3">
        {messages.map((msg) => (
          <div key={msg.id}>
            {msg.role === 'user' ? (
              <div className="flex justify-end">
                <div className={cn(
                  "max-w-[85%] border px-3 py-2",
                  msg.status === 'error' 
                    ? "border-destructive bg-destructive/10" 
                    : "bg-foreground text-background"
                )}>
                  <p className={cn("text-sm", msg.status === 'error' && "text-foreground")}>{msg.content}</p>
                  {msg.status === 'error' && (
                    <div className="flex items-center gap-2 mt-2 pt-2 border-t border-destructive">
                      <p className="text-xs text-destructive flex-1">{msg.error}</p>
                      <button 
                        onClick={() => handleRetry(msg.id)}
                        className="text-xs text-destructive underline flex items-center gap-1"
                      >
                        <RefreshCw className="w-3 h-3" />
                        retry
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ) : msg.role === 'assistant' ? (
              <div className="max-w-full">
                {renderAssistantContent(msg.content, msg.parsedUI)}
              </div>
            ) : null}
          </div>
        ))}
        
        {/* Streaming content */}
        {isStreaming && streamingContent && (
          <div className="max-w-full">
            {renderAssistantContent(streamingContent)}
          </div>
        )}
        
        {/* Loading indicator */}
        {isStreaming && !streamingContent && (
          <div className="flex items-center gap-2 py-2">
            <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
            <span className="text-sm text-muted-foreground">thinking</span>
            <span className="cursor-blink">_</span>
            <button 
              onClick={handleCancel}
              className="ml-auto text-xs text-muted-foreground underline"
            >
              cancel
            </button>
          </div>
        )}
      </div>
      
      {/* Input Area */}
      <div className="flex-shrink-0 border-t px-3 py-3 pb-safe">
        {inputError && (
          <div className="mb-2 px-2 py-1 border border-destructive text-destructive text-xs">
            {inputError}
          </div>
        )}
        
        <div className="flex items-end gap-2">
          <div className="flex-1 relative">
            <textarea
              value={inputValue}
              onChange={(e) => {
                setInputValue(e.target.value);
                setInputError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder="type a message..."
              rows={1}
              disabled={isStreaming}
              className="w-full p-3 pr-12 border bg-input resize-none text-sm disabled:opacity-50"
              style={{ minHeight: '44px', maxHeight: '120px' }}
            />
            <button
              onClick={() => isListening ? setIsListening(false) : setIsListening(true)}
              className="absolute right-2 bottom-2 h-8 w-8 flex items-center justify-center text-muted-foreground"
            >
              {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>
          </div>
          
          <button
            onClick={handleSend}
            disabled={isStreaming || !inputValue.trim()}
            className="h-11 w-11 border bg-foreground text-background flex items-center justify-center disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
      
      </div>{/* end main column */}

      {/* Desktop inline sidebar */}
      <div className="hidden lg:flex lg:flex-col lg:w-72 lg:border-l lg:bg-card lg:h-full lg:overflow-hidden lg:flex-shrink-0">
        <ProgressSidebar
          isOpen={true}
          inline={true}
          onClose={() => {}}
          onJumpToItem={(zoneId, itemId, itemTitle) => {
            setCurrentContext(itemId, null);
            sendToAPI(`Let's look at ${itemTitle} in the ${zoneId} area.`, messages);
          }}
        />
      </div>

      {/* Mobile overlay sidebar */}
      <div className="lg:hidden">
        <ProgressSidebar
          isOpen={showSidebar}
          onClose={() => setShowSidebar(false)}
          onJumpToItem={(zoneId, itemId, itemTitle) => {
            setCurrentContext(itemId, null);
            sendToAPI(`Let's look at ${itemTitle} in the ${zoneId} area.`, messages);
            setShowSidebar(false);
          }}
        />
      </div>
    </div>
  );
}
