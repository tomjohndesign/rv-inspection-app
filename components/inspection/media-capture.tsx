'use client';

import { useState, useRef, useEffect } from 'react';
import { useInspectionStore } from '@/lib/inspection-store';
import { Button } from '@/components/ui/button';
import { X, Camera, Video, Mic, Square, RotateCcw, Pencil } from 'lucide-react';
import { ImageAnnotator } from './image-annotator';
import { useSwipeBack } from '@/hooks/use-native-navigation';

interface MediaCaptureProps {
  itemId: string;
  stepIndex: number;
  type: 'photo' | 'video' | 'voice';
  onClose: () => void;
}

export function MediaCapture({ itemId, stepIndex, type, onClose }: MediaCaptureProps) {
  const { addStepMedia, stepMedia, getStepKey, updateMediaAnnotation } = useInspectionStore();
  const stepKey = getStepKey(itemId, stepIndex);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  
  // Enable swipe from left edge to close
  useSwipeBack(onClose);
  
  const [mode, setMode] = useState<'capture' | 'gallery'>('capture');
  const [isRecording, setIsRecording] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [showAnnotator, setShowAnnotator] = useState(false);
  const [savedMediaId, setSavedMediaId] = useState<string | null>(null);
  
  const currentMedia = stepMedia[stepKey] || [];
  const photos = currentMedia.filter(m => m.type === 'photo');
  
  useEffect(() => {
    // If we have photos and type is photo, show gallery first
    if (type === 'photo' && photos.length > 0) {
      setMode('gallery');
    } else if (type === 'photo' || type === 'video') {
      startCamera();
    } else if (type === 'voice') {
      startAudioRecording();
    }
    
    return () => {
      stopStream();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type, facingMode]);
  
  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode },
        audio: type === 'video',
      });
      streamRef.current = stream;
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setMode('capture');
    } catch {
      setError('Camera access denied. Please enable camera permissions.');
    }
  };
  
  const startAudioRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];
      
      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };
      
      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        setRecordedBlob(blob);
      };
      
      mediaRecorder.start();
      setIsRecording(true);
    } catch {
      setError('Microphone access denied. Please enable microphone permissions.');
    }
  };
  
  const stopStream = () => {
    try {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
        mediaRecorderRef.current.stop();
      }
    } catch {
      // Ignore errors from already-stopped recorder
    }
    mediaRecorderRef.current = null;
    
    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => {
          if (track.readyState === 'live') {
            track.stop();
          }
        });
      }
    } catch {
      // Ignore errors from already-stopped tracks
    }
    streamRef.current = null;
  };
  
  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        setCapturedImage(dataUrl);
      }
    }
  };
  
  const startVideoRecording = () => {
    if (streamRef.current) {
      const mediaRecorder = new MediaRecorder(streamRef.current);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];
      
      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };
      
      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'video/webm' });
        setRecordedBlob(blob);
      };
      
      mediaRecorder.start();
      setIsRecording(true);
    }
  };
  
  const stopRecording = () => {
    try {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
        mediaRecorderRef.current.stop();
      }
    } catch {
      // Ignore errors
    }
    setIsRecording(false);
  };
  
  const retake = () => {
    setCapturedImage(null);
    setRecordedBlob(null);
    if (type === 'photo' || type === 'video') {
      startCamera();
    } else if (type === 'voice') {
      startAudioRecording();
    }
  };
  
  const switchCamera = () => {
    stopStream();
    setFacingMode(prev => prev === 'environment' ? 'user' : 'environment');
  };
  
  const saveMedia = () => {
    if (type === 'photo' && capturedImage) {
      // Generate ID before adding
      const mediaId = `media-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
      addStepMedia(itemId, stepIndex, { type: 'photo', dataUrl: capturedImage });
      setSavedMediaId(mediaId);
      // Ask if they want to annotate
      setShowAnnotator(true);
    } else if ((type === 'video' || type === 'voice') && recordedBlob) {
      const reader = new FileReader();
      reader.onloadend = () => {
        addStepMedia(itemId, stepIndex, { 
          type, 
          dataUrl: reader.result as string 
        });
        onClose();
      };
      reader.readAsDataURL(recordedBlob);
    }
  };
  
  const saveWithoutAnnotate = () => {
    if (type === 'photo' && capturedImage) {
      addStepMedia(itemId, stepIndex, { type: 'photo', dataUrl: capturedImage });
    }
    onClose();
  };
  
  const openAnnotator = (mediaId: string) => {
    setSavedMediaId(mediaId);
    setShowAnnotator(true);
  };
  
  if (showAnnotator && savedMediaId) {
    const mediaItem = media[itemId]?.find(m => m.id === savedMediaId);
    if (mediaItem) {
      return (
        <ImageAnnotator
          itemId={itemId}
          mediaId={savedMediaId}
          imageUrl={mediaItem.dataUrl}
          onClose={onClose}
        />
      );
    }
  }
  
  // Gallery mode for existing photos
  if (mode === 'gallery' && type === 'photo') {
    return (
      <div className="fixed inset-0 z-50 bg-background flex flex-col">
        <div className="flex items-center justify-between p-4 pt-safe border-b">
          <Button 
            variant="ghost" 
            size="icon"
            onClick={onClose}
            className="h-10 w-10"
          >
            <X className="w-5 h-5" />
          </Button>
          
          <span className="text-sm font-medium">Photos ({photos.length})</span>
          
          <Button 
            variant="ghost" 
            size="icon"
            onClick={startCamera}
            className="h-10 w-10"
          >
            <Camera className="w-5 h-5" />
          </Button>
        </div>
        
        <div className="flex-1 overflow-auto p-4">
          <div className="grid grid-cols-2 gap-3">
            {photos.map((photo) => (
              <button
                key={photo.id}
                onClick={() => openAnnotator(photo.id)}
                className="aspect-square rounded-lg overflow-hidden border relative"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img 
                  src={photo.dataUrl} 
                  alt="" 
                  className="w-full h-full object-cover"
                />
                <div className="absolute bottom-2 right-2 bg-black/50 rounded-full p-1.5">
                  <Pencil className="w-3 h-3 text-white" />
                </div>
              </button>
            ))}
          </div>
          
          {photos.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <p className="text-muted-foreground text-sm mb-4">No photos yet</p>
              <Button onClick={startCamera}>
                <Camera className="w-4 h-4 mr-2" />
                Take Photo
              </Button>
            </div>
          )}
        </div>
      </div>
    );
  }
  
  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-4 pt-safe">
        <Button 
          variant="ghost" 
          size="icon"
          onClick={onClose}
          className="text-white h-10 w-10"
        >
          <X className="w-5 h-5" />
        </Button>
        
        <span className="text-white text-sm font-medium capitalize">{type}</span>
        
        {(type === 'photo' || type === 'video') && !capturedImage && !recordedBlob && (
          <Button 
            variant="ghost" 
            size="icon"
            onClick={switchCamera}
            className="text-white h-10 w-10"
          >
            <RotateCcw className="w-5 h-5" />
          </Button>
        )}
        {(capturedImage || recordedBlob || type === 'voice') && <div className="w-10" />}
      </div>
      
      {/* Error */}
      {error && (
        <div className="flex-1 flex items-center justify-center p-4">
          <p className="text-white text-center">{error}</p>
        </div>
      )}
      
      {/* Camera/Video Preview */}
      {!error && (type === 'photo' || type === 'video') && (
        <div className="flex-1 relative">
          {!capturedImage && !recordedBlob && (
            <video 
              ref={videoRef} 
              autoPlay 
              playsInline 
              muted={type === 'photo'}
              className="absolute inset-0 w-full h-full object-cover"
            />
          )}
          {capturedImage && (
            // eslint-disable-next-line @next/next/no-img-element
            <img 
              src={capturedImage} 
              alt="Captured" 
              className="absolute inset-0 w-full h-full object-cover"
            />
          )}
          {recordedBlob && type === 'video' && (
            <video 
              src={URL.createObjectURL(recordedBlob)}
              controls
              className="absolute inset-0 w-full h-full object-cover"
            />
          )}
          <canvas ref={canvasRef} className="hidden" />
        </div>
      )}
      
      {/* Voice Recording UI */}
      {!error && type === 'voice' && (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className={`w-24 h-24 rounded-full flex items-center justify-center mb-4 ${
              isRecording ? 'bg-white animate-pulse' : 'bg-white/20'
            }`}>
              <Mic className={`w-10 h-10 ${isRecording ? 'text-black' : 'text-white'}`} />
            </div>
            <p className="text-white text-sm">
              {isRecording ? 'Recording...' : recordedBlob ? 'Done' : 'Tap to start'}
            </p>
          </div>
        </div>
      )}
      
      {/* Controls */}
      <div className="p-4 pb-safe">
        {/* Capture/Record state */}
        {!capturedImage && !recordedBlob && (
          <div className="flex justify-center">
            {type === 'photo' && (
              <button
                onClick={capturePhoto}
                className="w-18 h-18 rounded-full bg-white flex items-center justify-center active:scale-95 transition-transform"
                style={{ width: 72, height: 72 }}
              >
                <div className="w-16 h-16 rounded-full border-4 border-black" />
              </button>
            )}
            {type === 'video' && (
              <button
                onClick={isRecording ? stopRecording : startVideoRecording}
                className={`w-18 h-18 rounded-full flex items-center justify-center active:scale-95 transition-transform ${
                  isRecording ? 'bg-white' : 'bg-white'
                }`}
                style={{ width: 72, height: 72 }}
              >
                {isRecording ? (
                  <Square className="w-8 h-8 text-red-500" fill="currentColor" />
                ) : (
                  <div className="w-16 h-16 rounded-full border-4 border-red-500" />
                )}
              </button>
            )}
            {type === 'voice' && isRecording && (
              <button
                onClick={stopRecording}
                className="w-18 h-18 rounded-full bg-white flex items-center justify-center active:scale-95 transition-transform"
                style={{ width: 72, height: 72 }}
              >
                <Square className="w-8 h-8 text-black" fill="currentColor" />
              </button>
            )}
          </div>
        )}
        
        {/* Review state */}
        {(capturedImage || recordedBlob) && (
          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={retake}
              className="flex-1 h-12 text-white border-white/30 bg-transparent hover:bg-white/10"
            >
              Retake
            </Button>
            {type === 'photo' ? (
              <>
                <Button
                  variant="outline"
                  onClick={saveWithoutAnnotate}
                  className="flex-1 h-12 text-white border-white/30 bg-transparent hover:bg-white/10"
                >
                  Save
                </Button>
                <Button
                  onClick={saveMedia}
                  className="flex-1 h-12 bg-white text-black hover:bg-white/90"
                >
                  <Pencil className="w-4 h-4 mr-2" />
                  Annotate
                </Button>
              </>
            ) : (
              <Button
                onClick={saveMedia}
                className="flex-1 h-12 bg-white text-black hover:bg-white/90"
              >
                Save
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
