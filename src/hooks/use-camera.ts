import { useState, useRef, useCallback } from 'react';

interface UseCameraOptions {
  video?: boolean | MediaTrackConstraints;
  audio?: boolean | MediaTrackConstraints;
  facingMode?: 'user' | 'environment';
}

interface UseCameraReturn {
  stream: MediaStream | null;
  isStreaming: boolean;
  error: string | null;
  videoRef: React.RefObject<HTMLVideoElement>;
  canvasRef: React.RefObject<HTMLCanvasElement>;
  startCamera: () => Promise<void>;
  stopCamera: () => void;
  takePhoto: () => string | null;
  startRecording: () => void;
  stopRecording: () => Blob | null;
  isRecording: boolean;
}

export function useCamera(options: UseCameraOptions = {}): UseCameraReturn {
  const {
    video = true,
    audio = false,
    facingMode = 'user',
  } = options;

  const [stream, setStream] = useState<MediaStream | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);

  const startCamera = useCallback(async () => {
    try {
      setError(null);
      
      const constraints: MediaStreamConstraints = {
        video: video ? {
          ...(typeof video === 'object' ? video : {}),
          facingMode,
        } : false,
        audio,
      };

      const mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
      
      setStream(mediaStream);
      setIsStreaming(true);

      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (err: any) {
      setError(err.message);
      setIsStreaming(false);
    }
  }, [video, audio, facingMode]);

  const stopCamera = useCallback(() => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
      setIsStreaming(false);
      
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
    }
  }, [stream]);

  const takePhoto = useCallback((): string | null => {
    if (!videoRef.current || !canvasRef.current || !isStreaming) {
      return null;
    }

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');

    if (!context) return null;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    
    return canvas.toDataURL('image/jpeg', 0.8);
  }, [isStreaming]);

  const startRecording = useCallback(() => {
    if (!stream || isRecording) return;

    try {
      recordedChunksRef.current = [];
      mediaRecorderRef.current = new MediaRecorder(stream);

      mediaRecorderRef.current.ondataavailable = (event) => {
        if (event.data.size > 0) {
          recordedChunksRef.current.push(event.data);
        }
      };

      mediaRecorderRef.current.start();
      setIsRecording(true);
    } catch (err: any) {
      setError(err.message);
    }
  }, [stream, isRecording]);

  const stopRecording = useCallback((): Blob | null => {
    if (!mediaRecorderRef.current || !isRecording) return null;

    return new Promise<Blob | null>((resolve) => {
      if (!mediaRecorderRef.current) {
        resolve(null);
        return;
      }

      mediaRecorderRef.current.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, {
          type: 'video/webm',
        });
        setIsRecording(false);
        resolve(blob);
      };

      mediaRecorderRef.current.stop();
    }) as any; // Type assertion for synchronous return
  }, [isRecording]);

  return {
    stream,
    isStreaming,
    error,
    videoRef,
    canvasRef,
    startCamera,
    stopCamera,
    takePhoto,
    startRecording,
    stopRecording,
    isRecording,
  };
}