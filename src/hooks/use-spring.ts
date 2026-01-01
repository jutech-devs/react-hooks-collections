import { useState, useEffect, useRef, useCallback } from 'react';

interface SpringConfig {
  tension?: number;
  friction?: number;
  precision?: number;
}

interface UseSpringReturn {
  value: number;
  isAnimating: boolean;
  set: (target: number) => void;
  stop: () => void;
}

export function useSpring(
  initialValue: number = 0,
  config: SpringConfig = {}
): UseSpringReturn {
  const {
    tension = 170,
    friction = 26,
    precision = 0.01,
  } = config;

  const [value, setValue] = useState(initialValue);
  const [isAnimating, setIsAnimating] = useState(false);
  
  const animationRef = useRef<number>();
  const targetRef = useRef(initialValue);
  const velocityRef = useRef(0);
  const currentValueRef = useRef(initialValue);

  const animate = useCallback(() => {
    const current = currentValueRef.current;
    const target = targetRef.current;
    const velocity = velocityRef.current;

    const distance = target - current;
    const spring = distance * tension * 0.001;
    const damper = velocity * friction * 0.001;
    
    velocityRef.current = velocity + spring - damper;
    currentValueRef.current = current + velocityRef.current * 0.016; // 60fps

    setValue(currentValueRef.current);

    const isClose = Math.abs(distance) < precision && Math.abs(velocityRef.current) < precision;
    
    if (isClose) {
      currentValueRef.current = target;
      velocityRef.current = 0;
      setValue(target);
      setIsAnimating(false);
      return;
    }

    animationRef.current = requestAnimationFrame(animate);
  }, [tension, friction, precision]);

  const set = useCallback((target: number) => {
    targetRef.current = target;
    
    if (!isAnimating) {
      setIsAnimating(true);
      animationRef.current = requestAnimationFrame(animate);
    }
  }, [animate, isAnimating]);

  const stop = useCallback(() => {
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
      setIsAnimating(false);
    }
  }, []);

  useEffect(() => {
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, []);

  return { value, isAnimating, set, stop };
}