'use client';

import { useState, useRef, useEffect } from 'react';
import { useInspectionStore } from '@/lib/inspection-store';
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
  const { addStepMedia, stepMedia, getStepKey } = useInspectionStore();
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
  const [annotatingMediaId, setAnnotatingMediaId] = useState<string | null>(null);
  const [annotatingImageUrl, setAnnotatingImageUrl] = useState<string | null>(null);
  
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
  
  const saveAndAnnotate = () => {
    if (type === 'photo' && capturedImage) {
      // Save photo first
      addStepMedia(itemId, stepIndex, { type: 'photo', dataUrl: capturedImage });
      
      // Get the newly added media (will be last in the array after save)
      // Use a timeout to ensure state is updated
      setTimeout(() => {
        const updated = useInspectionStore.getState().stepMedia[stepKey] || [];
        const newest = updated[updated.length - 1];
        if (newest) {
          setAnnotatingMediaId(newest.id);
          setAnnotatingImageUrl(newest.dataUrl);
          setShowAnnotator(true);
        } else {
          onClose();
        }
      }, 50);
    }
  };
  
  const saveWithoutAnnotate = () => {
    if (type === 'photo' && capturedImage) {
      addStepMedia(itemId, stepIndex, { type: 'photo', dataUrl: capturedImage });
      onClose();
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
  
  const openAnnotator = (mediaId: string, imageUrl: string) => {
    setAnnotatingMediaId(mediaId);
    setAnnotatingImageUrl(imageUrl);
    setShowAnnotator(true);
  };
  
  // Annotator view
  if (showAnnotator && annotatingMediaId && annotatingImageUrl) {
    return (
      <ImageAnnotator
        itemId={itemId}
        stepIndex={stepIndex}
        mediaId={annotatingMediaId}
        imageUrl={annotatingImageUrl}
        onClose={onClose}
      />
    );
  }
  
  // Gallery mode for existing photos
  if (mode === 'gallery' && type === 'photo') {
    return (
      <div className="fixed inset-0 z-50 bg-background flex flex-col">
        <div className="flex items-center justify-between px-2 py-2 pt-safe border-b">
          <button 
            onClick={onClose}
            className="h-11 w-11 flex items-center justify-center rounded-lg active:bg-muted"
            aria-label="Close"
          >
            <X className="w-6 h-6" />
          </button>
          
          <span className="font-medium">Photos ({photos.length})</span>
          
          <button 
            onClick={startCamera}
            className="h-11 w-11 flex items-center justify-center rounded-lg active:bg-muted"
            aria-label="Take new photo"
          >
            <Camera className="w-6 h-6" />
          </button>
        </div>
        
        <div className="flex-1 overflow-auto native-scroll p-4">
          <div className="grid grid-cols-2 gap-3">
            {photos.map((photo) => (
              <button
                key={photo.id}
                onClick={() => openAnnotator(photo.id, photo.dataUrl)}
                className="aspect-square rounded-lg overflow-hidden border relative active:opacity-80"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img 
                  src={photo.dataUrl} 
                  alt="" 
                  className="w-full h-full object-cover"
                />
                <div className="absolute bottom-2 right-2 bg-black/50 rounded-full p-2">
                  <Pencil className="w-4 h-4 text-white" />
                </div>
              </button>
            ))}
          </div>
          
          {photos.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <p className="text-muted-foreground text-sm mb-4">No photos yet</p>
              <button 
                onClick={startCamera}
                className="h-12 px-6 rounded-lg bg-foreground text-background font-medium flex items-center gap-2"
              >
                <Camera className="w-5 h-5" />
                Take Photo
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }
  
  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-2 py-2 pt-safe">
        <button 
          onClick={onClose}
          className="h-11 w-11 flex items-center justify-center rounded-lg text-white active:bg-white/20"
          aria-label="Close"
        >
          <X className="w-6 h-6" />
        </button>
        
        <span className="text-white font-medium capitalize">{type}</span>
        
        {(type === 'photo' || type === 'video') && !capturedImage && !recordedBlob && (
          <button 
            onClick={switchCamera}
            className="h-11 w-11 flex items-center justify-center rounded-lg text-white active:bg-white/20"
            aria-label="Switch camera"
          >
            <RotateCcw className="w-6 h-6" />
          </button>
        )}
        {(capturedImage || recordedBlob || type === 'voice') && <div className="w-11" />}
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
                className="w-[72px] h-[72px] rounded-full bg-white flex items-center justify-center active:scale-95 transition-transform"
                aria-label="Take photo"
              >
                <div className="w-16 h-16 rounded-full border-4 border-black" />
              </button>
            )}
            {type === 'video' && (
              <button
                onClick={isRecording ? stopRecording : startVideoRecording}
                className="w-[72px] h-[72px] rounded-full bg-white flex items-center justify-center active:scale-95 transition-transform"
                aria-label={isRecording ? 'Stop recording' : 'Start recording'}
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
                className="w-[72px] h-[72px] rounded-full bg-white flex items-center justify-center active:scale-95 transition-transform"
                aria-label="Stop recording"
              >
                <Square className="w-8 h-8 text-black" fill="currentColor" />
              </button>
            )}
          </div>
        )}
        
        {/* Review state */}
        {(capturedImage || recordedBlob) && (
          <div className="flex gap-3">
            <button
              onClick={retake}
              className="flex-1 h-12 rounded-lg border border-white/30 text-white font-medium active:bg-white/10"
            >
              Retake
            </button>
            {type === 'photo' ? (
              <>
                <button
                  onClick={saveWithoutAnnotate}
                  className="flex-1 h-12 rounded-lg border border-white/30 text-white font-medium active:bg-white/10"
                >
                  Save
                </button>
                <button
                  onClick={saveAndAnnotate}
                  className="flex-1 h-12 rounded-lg bg-white text-black font-medium flex items-center justify-center gap-2 active:bg-white/90"
                >
                  <Pencil className="w-5 h-5" />
                  Annotate
                </button>
              </>
            ) : (
              <button
                onClick={saveWithoutAnnotate}
                className="flex-1 h-12 rounded-lg bg-white text-black font-medium active:bg-white/90"
              >
                Save
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
