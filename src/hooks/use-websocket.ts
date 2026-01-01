import { useState, useRef, useCallback, useEffect } from 'react';

interface UseWebSocketOptions {
  reconnectAttempts?: number;
  reconnectInterval?: number;
  heartbeatInterval?: number;
  protocols?: string | string[];
  onOpen?: (event: Event) => void;
  onClose?: (event: CloseEvent) => void;
  onError?: (event: Event) => void;
  onMessage?: (event: MessageEvent) => void;
}

interface UseWebSocketReturn {
  readyState: number;
  lastMessage: MessageEvent | null;
  sendMessage: (message: string | ArrayBuffer | Blob) => void;
  connect: () => void;
  disconnect: () => void;
  isConnected: boolean;
  isConnecting: boolean;
  reconnectCount: number;
}

export function useWebSocket(
  url: string | null,
  options: UseWebSocketOptions = {}
): UseWebSocketReturn {
  const {
    reconnectAttempts = 3,
    reconnectInterval = 3000,
    heartbeatInterval = 30000,
    protocols,
    onOpen,
    onClose,
    onError,
    onMessage,
  } = options;

  const [readyState, setReadyState] = useState<number>(WebSocket.CLOSED);
  const [lastMessage, setLastMessage] = useState<MessageEvent | null>(null);
  const [reconnectCount, setReconnectCount] = useState(0);

  const ws = useRef<WebSocket | null>(null);
  const messageQueue = useRef<(string | ArrayBuffer | Blob)[]>([]);
  const reconnectTimeoutRef = useRef<number>();
  const heartbeatTimeoutRef = useRef<number>();

  const isConnected = readyState === WebSocket.OPEN;
  const isConnecting = readyState === WebSocket.CONNECTING;

  const sendHeartbeat = useCallback(() => {
    if (ws.current?.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify({ type: 'ping' }));
      
      heartbeatTimeoutRef.current = setTimeout(sendHeartbeat, heartbeatInterval);
    }
  }, [heartbeatInterval]);

  const processMessageQueue = useCallback(() => {
    while (messageQueue.current.length > 0 && ws.current?.readyState === WebSocket.OPEN) {
      const message = messageQueue.current.shift();
      if (message) {
        ws.current.send(message);
      }
    }
  }, []);

  const connect = useCallback(() => {
    if (!url || ws.current?.readyState === WebSocket.OPEN) return;

    try {
      ws.current = new WebSocket(url, protocols);
      setReadyState(WebSocket.CONNECTING);

      ws.current.onopen = (event) => {
        setReadyState(WebSocket.OPEN);
        setReconnectCount(0);
        processMessageQueue();
        sendHeartbeat();
        onOpen?.(event);
      };

      ws.current.onclose = (event) => {
        setReadyState(WebSocket.CLOSED);
        
        if (heartbeatTimeoutRef.current) {
          clearTimeout(heartbeatTimeoutRef.current);
        }

        onClose?.(event);

        // Auto-reconnect if not manually closed
        if (!event.wasClean && reconnectCount < reconnectAttempts) {
          reconnectTimeoutRef.current = setTimeout(() => {
            setReconnectCount(prev => prev + 1);
            connect();
          }, reconnectInterval);
        }
      };

      ws.current.onerror = (event) => {
        setReadyState(WebSocket.CLOSED);
        onError?.(event);
      };

      ws.current.onmessage = (event) => {
        setLastMessage(event);
        onMessage?.(event);
      };
    } catch (error) {
      setReadyState(WebSocket.CLOSED);
    }
  }, [url, protocols, reconnectCount, reconnectAttempts, reconnectInterval, processMessageQueue, sendHeartbeat, onOpen, onClose, onError, onMessage]);

  const disconnect = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
    }
    
    if (heartbeatTimeoutRef.current) {
      clearTimeout(heartbeatTimeoutRef.current);
    }

    if (ws.current) {
      ws.current.close(1000, 'Manual disconnect');
      ws.current = null;
    }
    
    setReadyState(WebSocket.CLOSED);
    setReconnectCount(0);
  }, []);

  const sendMessage = useCallback((message: string | ArrayBuffer | Blob) => {
    if (ws.current?.readyState === WebSocket.OPEN) {
      ws.current.send(message);
    } else {
      // Queue message for when connection is established
      messageQueue.current.push(message);
    }
  }, []);

  useEffect(() => {
    if (url) {
      connect();
    }

    return () => {
      disconnect();
    };
  }, [url]);

  useEffect(() => {
    return () => {
      disconnect();
    };
  }, [disconnect]);

  return {
    readyState,
    lastMessage,
    sendMessage,
    connect,
    disconnect,
    isConnected,
    isConnecting,
    reconnectCount,
  };
}