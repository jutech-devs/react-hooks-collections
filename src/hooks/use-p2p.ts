import { useState, useRef, useCallback, useEffect } from 'react';

interface PeerConnection {
  id: string;
  connection: RTCPeerConnection;
  dataChannel?: RTCDataChannel;
  status: 'connecting' | 'connected' | 'disconnected' | 'failed';
}

interface P2PMessage {
  type: string;
  data: any;
  from: string;
  timestamp: number;
}

interface UseP2POptions {
  iceServers?: RTCIceServer[];
  maxPeers?: number;
  heartbeatInterval?: number;
  reconnectAttempts?: number;
}

interface UseP2PReturn {
  peers: Map<string, PeerConnection>;
  isHost: boolean;
  networkId: string | null;
  messages: P2PMessage[];
  createNetwork: () => string;
  joinNetwork: (networkId: string) => Promise<void>;
  sendMessage: (message: any, targetPeer?: string) => void;
  broadcast: (message: any) => void;
  disconnect: () => void;
  addPeer: (peerId: string) => Promise<void>;
  removePeer: (peerId: string) => void;
  getNetworkTopology: () => { nodes: string[]; connections: [string, string][] };
}

export function useP2P(options: UseP2POptions = {}): UseP2PReturn {
  const {
    iceServers = [{ urls: 'stun:stun.l.google.com:19302' }],
    maxPeers = 10,
    heartbeatInterval = 30000,
    reconnectAttempts = 3,
  } = options;

  const [peers, setPeers] = useState<Map<string, PeerConnection>>(new Map());
  const [isHost, setIsHost] = useState(false);
  const [networkId, setNetworkId] = useState<string | null>(null);
  const [messages, setMessages] = useState<P2PMessage[]>([]);

  const localPeerIdRef = useRef<string>(generatePeerId());
  const signalingServerRef = useRef<WebSocket | null>(null);
  const heartbeatIntervalRef = useRef<number>();

  function generatePeerId(): string {
    return Math.random().toString(36).substr(2, 9);
  }

  const createPeerConnection = useCallback(async (peerId: string): Promise<RTCPeerConnection> => {
    const pc = new RTCPeerConnection({ iceServers });

    pc.onicecandidate = (event) => {
      if (event.candidate && signalingServerRef.current) {
        signalingServerRef.current.send(JSON.stringify({
          type: 'ice-candidate',
          candidate: event.candidate,
          from: localPeerIdRef.current,
          to: peerId,
        }));
      }
    };

    pc.onconnectionstatechange = () => {
      setPeers(prev => {
        const newPeers = new Map(prev);
        const peer = newPeers.get(peerId);
        if (peer) {
          peer.status = pc.connectionState as any;
          if (pc.connectionState === 'failed' || pc.connectionState === 'disconnected') {
            // Attempt reconnection
            setTimeout(() => reconnectPeer(peerId), 1000);
          }
        }
        return newPeers;
      });
    };

    return pc;
  }, [iceServers]);

  const setupDataChannel = useCallback((pc: RTCPeerConnection, peerId: string) => {
    const dataChannel = pc.createDataChannel('messages', {
      ordered: true,
    });

    dataChannel.onopen = () => {
      console.log(`Data channel opened with ${peerId}`);
    };

    dataChannel.onmessage = (event) => {
      try {
        const message: P2PMessage = JSON.parse(event.data);
        setMessages(prev => [...prev, message]);
        
        // Forward message to other peers (flooding algorithm)
        if (message.type !== 'heartbeat') {
          forwardMessage(message, peerId);
        }
      } catch (error) {
        console.error('Failed to parse message:', error);
      }
    };

    pc.ondatachannel = (event) => {
      const channel = event.channel;
      channel.onmessage = dataChannel.onmessage;
    };

    return dataChannel;
  }, []);

  const forwardMessage = useCallback((message: P2PMessage, excludePeer: string) => {
    peers.forEach((peer, peerId) => {
      if (peerId !== excludePeer && peer.dataChannel?.readyState === 'open') {
        peer.dataChannel.send(JSON.stringify(message));
      }
    });
  }, [peers]);

  const reconnectPeer = useCallback(async (peerId: string) => {
    const peer = peers.get(peerId);
    if (!peer) return;

    for (let attempt = 0; attempt < reconnectAttempts; attempt++) {
      try {
        const newPc = await createPeerConnection(peerId);
        const dataChannel = setupDataChannel(newPc, peerId);

        setPeers(prev => {
          const newPeers = new Map(prev);
          newPeers.set(peerId, {
            ...peer,
            connection: newPc,
            dataChannel,
            status: 'connecting',
          });
          return newPeers;
        });

        // Create offer for reconnection
        const offer = await newPc.createOffer();
        await newPc.setLocalDescription(offer);

        if (signalingServerRef.current) {
          signalingServerRef.current.send(JSON.stringify({
            type: 'offer',
            offer,
            from: localPeerIdRef.current,
            to: peerId,
          }));
        }

        break;
      } catch (error) {
        console.error(`Reconnection attempt ${attempt + 1} failed:`, error);
        if (attempt === reconnectAttempts - 1) {
          removePeer(peerId);
        }
      }
    }
  }, [peers, reconnectAttempts, createPeerConnection, setupDataChannel]);

  const createNetwork = useCallback((): string => {
    const newNetworkId = generatePeerId();
    setNetworkId(newNetworkId);
    setIsHost(true);

    // In a real implementation, you'd connect to a signaling server
    // For demo purposes, we'll simulate it
    console.log(`Created network: ${newNetworkId}`);
    
    return newNetworkId;
  }, []);

  const joinNetwork = useCallback(async (targetNetworkId: string) => {
    setNetworkId(targetNetworkId);
    setIsHost(false);

    // In a real implementation, you'd connect to signaling server
    // and discover peers in the network
    console.log(`Joined network: ${targetNetworkId}`);
  }, []);

  const addPeer = useCallback(async (peerId: string) => {
    if (peers.has(peerId) || peers.size >= maxPeers) return;

    try {
      const pc = await createPeerConnection(peerId);
      const dataChannel = setupDataChannel(pc, peerId);

      const newPeer: PeerConnection = {
        id: peerId,
        connection: pc,
        dataChannel,
        status: 'connecting',
      };

      setPeers(prev => new Map(prev).set(peerId, newPeer));

      // Create offer
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      // In real implementation, send via signaling server
      console.log(`Created offer for peer ${peerId}`);
    } catch (error) {
      console.error(`Failed to add peer ${peerId}:`, error);
    }
  }, [peers, maxPeers, createPeerConnection, setupDataChannel]);

  const removePeer = useCallback((peerId: string) => {
    const peer = peers.get(peerId);
    if (peer) {
      peer.connection.close();
      setPeers(prev => {
        const newPeers = new Map(prev);
        newPeers.delete(peerId);
        return newPeers;
      });
    }
  }, [peers]);

  const sendMessage = useCallback((message: any, targetPeer?: string) => {
    const p2pMessage: P2PMessage = {
      type: 'user-message',
      data: message,
      from: localPeerIdRef.current,
      timestamp: Date.now(),
    };

    if (targetPeer) {
      const peer = peers.get(targetPeer);
      if (peer?.dataChannel?.readyState === 'open') {
        peer.dataChannel.send(JSON.stringify(p2pMessage));
      }
    } else {
      broadcast(message);
    }

    setMessages(prev => [...prev, p2pMessage]);
  }, [peers]);

  const broadcast = useCallback((message: any) => {
    const p2pMessage: P2PMessage = {
      type: 'broadcast',
      data: message,
      from: localPeerIdRef.current,
      timestamp: Date.now(),
    };

    peers.forEach(peer => {
      if (peer.dataChannel?.readyState === 'open') {
        peer.dataChannel.send(JSON.stringify(p2pMessage));
      }
    });
  }, [peers]);

  const disconnect = useCallback(() => {
    peers.forEach(peer => {
      peer.connection.close();
    });
    
    setPeers(new Map());
    setNetworkId(null);
    setIsHost(false);
    
    if (signalingServerRef.current) {
      signalingServerRef.current.close();
    }
    
    if (heartbeatIntervalRef.current) {
      clearInterval(heartbeatIntervalRef.current);
    }
  }, [peers]);

  const getNetworkTopology = useCallback(() => {
    const nodes = [localPeerIdRef.current, ...Array.from(peers.keys())];
    const connections: [string, string][] = [];
    
    peers.forEach((peer, peerId) => {
      if (peer.status === 'connected') {
        connections.push([localPeerIdRef.current, peerId]);
      }
    });

    return { nodes, connections };
  }, [peers]);

  // Heartbeat mechanism
  useEffect(() => {
    if (peers.size > 0) {
      heartbeatIntervalRef.current = setInterval(() => {
        const heartbeat: P2PMessage = {
          type: 'heartbeat',
          data: { timestamp: Date.now() },
          from: localPeerIdRef.current,
          timestamp: Date.now(),
        };

        peers.forEach(peer => {
          if (peer.dataChannel?.readyState === 'open') {
            peer.dataChannel.send(JSON.stringify(heartbeat));
          }
        });
      }, heartbeatInterval);
    }

    return () => {
      if (heartbeatIntervalRef.current) {
        clearInterval(heartbeatIntervalRef.current);
      }
    };
  }, [peers, heartbeatInterval]);

  return {
    peers,
    isHost,
    networkId,
    messages,
    createNetwork,
    joinNetwork,
    sendMessage,
    broadcast,
    disconnect,
    addPeer,
    removePeer,
    getNetworkTopology,
  };
}