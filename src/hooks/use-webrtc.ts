import { useState, useRef, useCallback } from 'react';

interface UseWebRTCReturn {
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  isConnected: boolean;
  isConnecting: boolean;
  error: string | null;
  startCall: (constraints?: MediaStreamConstraints) => Promise<void>;
  endCall: () => void;
  createOffer: () => Promise<RTCSessionDescriptionInit | null>;
  createAnswer: (offer: RTCSessionDescriptionInit) => Promise<RTCSessionDescriptionInit | null>;
  addAnswer: (answer: RTCSessionDescriptionInit) => Promise<void>;
  addIceCandidate: (candidate: RTCIceCandidateInit) => Promise<void>;
}

export function useWebRTC(
  configuration: RTCConfiguration = {
    iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
  }
): UseWebRTCReturn {
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const peerConnection = useRef<RTCPeerConnection | null>(null);
  const onIceCandidate = useRef<((candidate: RTCIceCandidate) => void) | null>(null);

  const initializePeerConnection = useCallback(() => {
    peerConnection.current = new RTCPeerConnection(configuration);
    
    peerConnection.current.onicecandidate = (event) => {
      if (event.candidate && onIceCandidate.current) {
        onIceCandidate.current(event.candidate);
      }
    };

    peerConnection.current.ontrack = (event) => {
      setRemoteStream(event.streams[0]);
    };

    peerConnection.current.onconnectionstatechange = () => {
      const state = peerConnection.current?.connectionState;
      setIsConnected(state === 'connected');
      setIsConnecting(state === 'connecting');
    };
  }, [configuration]);

  const startCall = useCallback(async (constraints: MediaStreamConstraints = { video: true, audio: true }) => {
    try {
      setError(null);
      setIsConnecting(true);
      
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      setLocalStream(stream);
      
      initializePeerConnection();
      
      stream.getTracks().forEach(track => {
        peerConnection.current?.addTrack(track, stream);
      });
    } catch (err: any) {
      setError(err.message);
      setIsConnecting(false);
    }
  }, [initializePeerConnection]);

  const endCall = useCallback(() => {
    localStream?.getTracks().forEach(track => track.stop());
    peerConnection.current?.close();
    
    setLocalStream(null);
    setRemoteStream(null);
    setIsConnected(false);
    setIsConnecting(false);
    peerConnection.current = null;
  }, [localStream]);

  const createOffer = useCallback(async () => {
    if (!peerConnection.current) return null;
    
    try {
      const offer = await peerConnection.current.createOffer();
      await peerConnection.current.setLocalDescription(offer);
      return offer;
    } catch (err: any) {
      setError(err.message);
      return null;
    }
  }, []);

  const createAnswer = useCallback(async (offer: RTCSessionDescriptionInit) => {
    if (!peerConnection.current) return null;
    
    try {
      await peerConnection.current.setRemoteDescription(offer);
      const answer = await peerConnection.current.createAnswer();
      await peerConnection.current.setLocalDescription(answer);
      return answer;
    } catch (err: any) {
      setError(err.message);
      return null;
    }
  }, []);

  const addAnswer = useCallback(async (answer: RTCSessionDescriptionInit) => {
    if (!peerConnection.current) return;
    
    try {
      await peerConnection.current.setRemoteDescription(answer);
    } catch (err: any) {
      setError(err.message);
    }
  }, []);

  const addIceCandidate = useCallback(async (candidate: RTCIceCandidateInit) => {
    if (!peerConnection.current) return;
    
    try {
      await peerConnection.current.addIceCandidate(candidate);
    } catch (err: any) {
      setError(err.message);
    }
  }, []);

  return {
    localStream,
    remoteStream,
    isConnected,
    isConnecting,
    error,
    startCall,
    endCall,
    createOffer,
    createAnswer,
    addAnswer,
    addIceCandidate,
  };
}