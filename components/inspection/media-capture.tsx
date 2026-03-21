'use client';

import { useState, useRef, useEffect } from 'react';
import { useInspectionStore } from '@/lib/inspection-store';
import { Button } from '@/components/ui/button';
import { X, Camera, Video, Mic, Square, RotateCcw } from 'lucide-react';

interface MediaCaptureProps {
  itemId: string;
  type: 'photo' | 'video' | 'voice';
  onClose: () => void;
}

export function MediaCapture({ itemId, type, onClose }: MediaCaptureProps) {
  const { addMedia } = useInspectionStore();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  
  const [isRecording, setIsRecording] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  
  useEffect(() => {
    if (type === 'photo' || type === 'video') {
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
    } catch (err) {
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
    } catch (err) {
      setError('Microphone access denied. Please enable microphone permissions.');
    }
  };
  
  const stopStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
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
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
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
      addMedia(itemId, { type: 'photo', dataUrl: capturedImage });
    } else if ((type === 'video' || type === 'voice') && recordedBlob) {
      const reader = new FileReader();
      reader.onloadend = () => {
        addMedia(itemId, { 
          type, 
          dataUrl: reader.result as string 
        });
      };
      reader.readAsDataURL(recordedBlob);
    }
    onClose();
  };
  
  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-4 pt-safe">
        <Button 
          variant="ghost" 
          size="icon"
          onClick={onClose}
          className="text-white touch-target"
        >
          <X className="w-6 h-6" />
        </Button>
        
        <span className="text-white text-sm font-medium capitalize">{type}</span>
        
        {(type === 'photo' || type === 'video') && !capturedImage && !recordedBlob && (
          <Button 
            variant="ghost" 
            size="icon"
            onClick={switchCamera}
            className="text-white touch-target"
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
            <div className={`w-32 h-32 rounded-full flex items-center justify-center mb-4 ${
              isRecording ? 'bg-destructive animate-pulse' : 'bg-muted'
            }`}>
              <Mic className="w-12 h-12 text-white" />
            </div>
            <p className="text-white">
              {isRecording ? 'Recording...' : recordedBlob ? 'Recording complete' : 'Tap to start'}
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
              <Button
                onClick={capturePhoto}
                className="w-20 h-20 rounded-full bg-white hover:bg-gray-200 touch-target"
              >
                <Camera className="w-8 h-8 text-black" />
              </Button>
            )}
            {type === 'video' && (
              <Button
                onClick={isRecording ? stopRecording : startVideoRecording}
                className={`w-20 h-20 rounded-full touch-target ${
                  isRecording ? 'bg-destructive hover:bg-destructive/90' : 'bg-white hover:bg-gray-200'
                }`}
              >
                {isRecording ? (
                  <Square className="w-8 h-8 text-white" />
                ) : (
                  <Video className="w-8 h-8 text-black" />
                )}
              </Button>
            )}
            {type === 'voice' && isRecording && (
              <Button
                onClick={stopRecording}
                className="w-20 h-20 rounded-full bg-destructive hover:bg-destructive/90 touch-target"
              >
                <Square className="w-8 h-8 text-white" />
              </Button>
            )}
          </div>
        )}
        
        {/* Review state */}
        {(capturedImage || recordedBlob) && (
          <div className="flex gap-4">
            <Button
              variant="outline"
              onClick={retake}
              className="flex-1 h-14 text-white border-white hover:bg-white/10 touch-target"
            >
              Retake
            </Button>
            <Button
              onClick={saveMedia}
              className="flex-1 h-14 bg-white text-black hover:bg-gray-200 touch-target"
            >
              Save
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
