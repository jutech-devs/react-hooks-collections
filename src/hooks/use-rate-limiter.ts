import { useState, useRef, useCallback, useEffect } from 'react';

interface RateLimiterOptions {
  maxRequests?: number;
  windowMs?: number;
  strategy?: 'sliding-window' | 'fixed-window' | 'token-bucket';
  retryAfter?: number;
  onRateLimit?: (retryAfter: number) => void;
  onReset?: () => void;
}

interface RateLimiterState {
  remaining: number;
  resetTime: number;
  isLimited: boolean;
  retryAfter: number;
}

interface UseRateLimiterReturn {
  state: RateLimiterState;
  canMakeRequest: () => boolean;
  makeRequest: <T>(requestFn: () => Promise<T>) => Promise<T>;
  reset: () => void;
  getWaitTime: () => number;
}

export function useRateLimiter(options: RateLimiterOptions = {}): UseRateLimiterReturn {
  const {
    maxRequests = 100,
    windowMs = 60000, // 1 minute
    strategy = 'sliding-window',
    retryAfter = 1000,
    onRateLimit,
    onReset,
  } = options;

  const [state, setState] = useState<RateLimiterState>({
    remaining: maxRequests,
    resetTime: Date.now() + windowMs,
    isLimited: false,
    retryAfter: 0,
  });

  const requestTimestamps = useRef<number[]>([]);
  const tokens = useRef<number>(maxRequests);
  const lastRefill = useRef<number>(Date.now());
  const resetTimeoutRef = useRef<number>();

  // Token bucket refill rate (tokens per second)
  const refillRate = maxRequests / (windowMs / 1000);

  const updateTokenBucket = useCallback(() => {
    const now = Date.now();
    const timePassed = (now - lastRefill.current) / 1000;
    const tokensToAdd = timePassed * refillRate;
    
    tokens.current = Math.min(maxRequests, tokens.current + tokensToAdd);
    lastRefill.current = now;
  }, [maxRequests, refillRate]);

  const canMakeRequest = useCallback((): boolean => {
    const now = Date.now();

    switch (strategy) {
      case 'fixed-window':
        if (now >= state.resetTime) {
          // Reset window
          setState(prev => ({
            ...prev,
            remaining: maxRequests,
            resetTime: now + windowMs,
            isLimited: false,
            retryAfter: 0,
          }));
          return true;
        }
        return state.remaining > 0;

      case 'sliding-window':
        // Remove timestamps outside the window
        requestTimestamps.current = requestTimestamps.current.filter(
          timestamp => now - timestamp < windowMs
        );
        return requestTimestamps.current.length < maxRequests;

      case 'token-bucket':
        updateTokenBucket();
        return tokens.current >= 1;

      default:
        return true;
    }
  }, [strategy, state, maxRequests, windowMs, updateTokenBucket]);

  const makeRequest = useCallback(async <T>(requestFn: () => Promise<T>): Promise<T> => {
    if (!canMakeRequest()) {
      const waitTime = getWaitTime();
      
      setState(prev => ({
        ...prev,
        isLimited: true,
        retryAfter: waitTime,
      }));

      onRateLimit?.(waitTime);
      
      throw new Error(`Rate limit exceeded. Retry after ${waitTime}ms`);
    }

    const now = Date.now();

    // Update state based on strategy
    switch (strategy) {
      case 'fixed-window':
        setState(prev => ({
          ...prev,
          remaining: Math.max(0, prev.remaining - 1),
          isLimited: prev.remaining <= 1,
        }));
        break;

      case 'sliding-window':
        requestTimestamps.current.push(now);
        setState(prev => ({
          ...prev,
          remaining: Math.max(0, maxRequests - requestTimestamps.current.length),
          resetTime: now + windowMs,
          isLimited: requestTimestamps.current.length >= maxRequests,
        }));
        break;

      case 'token-bucket':
        updateTokenBucket();
        tokens.current = Math.max(0, tokens.current - 1);
        setState(prev => ({
          ...prev,
          remaining: Math.floor(tokens.current),
          isLimited: tokens.current < 1,
        }));
        break;
    }

    try {
      const result = await requestFn();
      
      // Reset rate limit state on successful request
      if (state.isLimited) {
        setState(prev => ({ ...prev, isLimited: false, retryAfter: 0 }));
      }
      
      return result;
    } catch (error) {
      // Don't consume rate limit on failed requests (optional behavior)
      throw error;
    }
  }, [canMakeRequest, strategy, state, maxRequests, windowMs, updateTokenBucket, onRateLimit]);

  const getWaitTime = useCallback((): number => {
    const now = Date.now();

    switch (strategy) {
      case 'fixed-window':
        return Math.max(0, state.resetTime - now);

      case 'sliding-window':
        if (requestTimestamps.current.length === 0) return 0;
        const oldestRequest = requestTimestamps.current[0];
        return Math.max(0, windowMs - (now - oldestRequest));

      case 'token-bucket':
        updateTokenBucket();
        if (tokens.current >= 1) return 0;
        return Math.ceil((1 - tokens.current) / refillRate * 1000);

      default:
        return retryAfter;
    }
  }, [strategy, state, windowMs, updateTokenBucket, refillRate, retryAfter]);

  const reset = useCallback(() => {
    requestTimestamps.current = [];
    tokens.current = maxRequests;
    lastRefill.current = Date.now();
    
    setState({
      remaining: maxRequests,
      resetTime: Date.now() + windowMs,
      isLimited: false,
      retryAfter: 0,
    });

    if (resetTimeoutRef.current) {
      clearTimeout(resetTimeoutRef.current);
    }

    onReset?.();
  }, [maxRequests, windowMs, onReset]);

  // Auto-reset for fixed window strategy
  useEffect(() => {
    if (strategy === 'fixed-window') {
      const timeUntilReset = state.resetTime - Date.now();
      
      if (timeUntilReset > 0) {
        resetTimeoutRef.current = setTimeout(() => {
          setState(prev => ({
            ...prev,
            remaining: maxRequests,
            resetTime: Date.now() + windowMs,
            isLimited: false,
            retryAfter: 0,
          }));
        }, timeUntilReset);
      }
    }

    return () => {
      if (resetTimeoutRef.current) {
        clearTimeout(resetTimeoutRef.current);
      }
    };
  }, [strategy, state.resetTime, maxRequests, windowMs]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (resetTimeoutRef.current) {
        clearTimeout(resetTimeoutRef.current);
      }
    };
  }, []);

  return {
    state,
    canMakeRequest,
    makeRequest,
    reset,
    getWaitTime,
  };
}