import { useState, useEffect, useRef, useCallback } from 'react';

interface UseIdleOptions {
  timeout?: number;
  events?: string[];
  initialState?: boolean;
}

export function useIdle(options: UseIdleOptions = {}) {
  const {
    timeout = 60000, // 1 minute
    events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart'],
    initialState = false,
  } = options;

  const [idle, setIdle] = useState(initialState);
  const timeoutRef = useRef<NodeJS.Timeout>();

  const resetTimeout = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    setIdle(false);
    timeoutRef.current = setTimeout(() => {
      setIdle(true);
    }, timeout);
  }, [timeout]);

  useEffect(() => {
    events.forEach(event => {
      document.addEventListener(event, resetTimeout, true);
    });

    resetTimeout();

    return () => {
      events.forEach(event => {
        document.removeEventListener(event, resetTimeout, true);
      });
      
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [events, resetTimeout]);

  return idle;
}