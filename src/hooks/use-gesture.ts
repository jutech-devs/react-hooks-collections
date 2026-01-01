import { useState, useRef, useCallback, useEffect } from 'react';

interface Point {
  x: number;
  y: number;
}

interface GestureState {
  isActive: boolean;
  startPoint: Point | null;
  currentPoint: Point | null;
  velocity: Point;
  distance: number;
  angle: number;
  direction: 'up' | 'down' | 'left' | 'right' | null;
  duration: number;
  scale: number;
  rotation: number;
}

interface GestureHandlers {
  onSwipe?: (gesture: GestureState) => void;
  onPinch?: (gesture: GestureState) => void;
  onRotate?: (gesture: GestureState) => void;
  onTap?: (point: Point) => void;
  onDoubleTap?: (point: Point) => void;
  onLongPress?: (point: Point) => void;
  onPan?: (gesture: GestureState) => void;
}

interface GestureOptions {
  swipeThreshold?: number;
  pinchThreshold?: number;
  rotationThreshold?: number;
  longPressDelay?: number;
  doubleTapDelay?: number;
  panThreshold?: number;
}

interface UseGestureReturn {
  gestureState: GestureState;
  bind: () => {
    onTouchStart: (e: TouchEvent) => void;
    onTouchMove: (e: TouchEvent) => void;
    onTouchEnd: (e: TouchEvent) => void;
    onMouseDown: (e: MouseEvent) => void;
    onMouseMove: (e: MouseEvent) => void;
    onMouseUp: (e: MouseEvent) => void;
  };
}

export function useGesture(
  handlers: GestureHandlers = {},
  options: GestureOptions = {}
): UseGestureReturn {
  const {
    swipeThreshold = 50,
    pinchThreshold = 0.1,
    rotationThreshold = 15,
    longPressDelay = 500,
    doubleTapDelay = 300,
    panThreshold = 10,
  } = options;

  const [gestureState, setGestureState] = useState<GestureState>({
    isActive: false,
    startPoint: null,
    currentPoint: null,
    velocity: { x: 0, y: 0 },
    distance: 0,
    angle: 0,
    direction: null,
    duration: 0,
    scale: 1,
    rotation: 0,
  });

  const startTimeRef = useRef<number>(0);
  const lastTapRef = useRef<number>(0);
  const longPressTimeoutRef = useRef<NodeJS.Timeout>();
  const initialTouchesRef = useRef<Touch[]>([]);
  const lastVelocityRef = useRef<Point>({ x: 0, y: 0 });

  const getDistance = useCallback((p1: Point, p2: Point): number => {
    return Math.sqrt(Math.pow(p2.x - p1.x, 2) + Math.pow(p2.y - p1.y, 2));
  }, []);

  const getAngle = useCallback((p1: Point, p2: Point): number => {
    return Math.atan2(p2.y - p1.y, p2.x - p1.x) * (180 / Math.PI);
  }, []);

  const getDirection = useCallback((angle: number): 'up' | 'down' | 'left' | 'right' => {
    const absAngle = Math.abs(angle);
    if (absAngle < 45) return 'right';
    if (absAngle > 135) return 'left';
    return angle > 0 ? 'down' : 'up';
  }, []);

  const getTouchCenter = useCallback((touches: Touch[]): Point => {
    const x = touches.reduce((sum, touch) => sum + touch.clientX, 0) / touches.length;
    const y = touches.reduce((sum, touch) => sum + touch.clientY, 0) / touches.length;
    return { x, y };
  }, []);

  const handleStart = useCallback((point: Point, touches?: Touch[]) => {
    startTimeRef.current = Date.now();
    initialTouchesRef.current = touches || [];
    
    setGestureState(prev => ({
      ...prev,
      isActive: true,
      startPoint: point,
      currentPoint: point,
    }));

    // Long press detection
    longPressTimeoutRef.current = setTimeout(() => {
      handlers.onLongPress?.(point);
    }, longPressDelay);

    // Double tap detection
    const now = Date.now();
    if (now - lastTapRef.current < doubleTapDelay) {
      handlers.onDoubleTap?.(point);
      lastTapRef.current = 0;
    } else {
      lastTapRef.current = now;
    }
  }, [handlers, longPressDelay, doubleTapDelay]);

  const handleMove = useCallback((point: Point, touches?: Touch[]) => {
    if (!gestureState.isActive || !gestureState.startPoint) return;

    const distance = getDistance(gestureState.startPoint, point);
    const angle = getAngle(gestureState.startPoint, point);
    const direction = getDirection(angle);
    const duration = Date.now() - startTimeRef.current;

    // Calculate velocity
    const timeDelta = 16; // Assume 60fps
    const velocity = {
      x: (point.x - (gestureState.currentPoint?.x || point.x)) / timeDelta,
      y: (point.y - (gestureState.currentPoint?.y || point.y)) / timeDelta,
    };

    let scale = 1;
    let rotation = 0;

    // Multi-touch gestures
    if (touches && touches.length === 2 && initialTouchesRef.current.length === 2) {
      const currentDistance = getDistance(
        { x: touches[0].clientX, y: touches[0].clientY },
        { x: touches[1].clientX, y: touches[1].clientY }
      );
      
      const initialDistance = getDistance(
        { x: initialTouchesRef.current[0].clientX, y: initialTouchesRef.current[0].clientY },
        { x: initialTouchesRef.current[1].clientX, y: initialTouchesRef.current[1].clientY }
      );

      scale = currentDistance / initialDistance;

      const currentAngle = getAngle(
        { x: touches[0].clientX, y: touches[0].clientY },
        { x: touches[1].clientX, y: touches[1].clientY }
      );
      
      const initialAngle = getAngle(
        { x: initialTouchesRef.current[0].clientX, y: initialTouchesRef.current[0].clientY },
        { x: initialTouchesRef.current[1].clientX, y: initialTouchesRef.current[1].clientY }
      );

      rotation = currentAngle - initialAngle;

      // Pinch detection
      if (Math.abs(scale - 1) > pinchThreshold) {
        handlers.onPinch?.({
          ...gestureState,
          scale,
          distance,
          angle,
          direction,
          duration,
          velocity,
          rotation,
        });
      }

      // Rotation detection
      if (Math.abs(rotation) > rotationThreshold) {
        handlers.onRotate?.({
          ...gestureState,
          rotation,
          scale,
          distance,
          angle,
          direction,
          duration,
          velocity,
        });
      }
    }

    const newState = {
      ...gestureState,
      currentPoint: point,
      velocity,
      distance,
      angle,
      direction,
      duration,
      scale,
      rotation,
    };

    setGestureState(newState);

    // Pan detection
    if (distance > panThreshold) {
      handlers.onPan?.(newState);
    }

    lastVelocityRef.current = velocity;

    // Clear long press if moved too much
    if (distance > panThreshold && longPressTimeoutRef.current) {
      clearTimeout(longPressTimeoutRef.current);
    }
  }, [gestureState, getDistance, getAngle, getDirection, handlers, panThreshold]);

  const handleEnd = useCallback((point: Point) => {
    if (!gestureState.isActive || !gestureState.startPoint) return;

    const distance = getDistance(gestureState.startPoint, point);
    const angle = getAngle(gestureState.startPoint, point);
    const direction = getDirection(angle);
    const velocity = lastVelocityRef.current;

    // Swipe detection
    if (distance > swipeThreshold && Math.abs(velocity.x) + Math.abs(velocity.y) > 0.5) {
      handlers.onSwipe?.({
        ...gestureState,
        currentPoint: point,
        velocity,
        distance,
        angle,
        direction,
        duration: Date.now() - startTimeRef.current,
      });
    }

    // Tap detection (if no significant movement)
    if (distance < panThreshold) {
      setTimeout(() => {
        if (lastTapRef.current !== 0) {
          handlers.onTap?.(point);
        }
      }, doubleTapDelay);
    }

    setGestureState(prev => ({
      ...prev,
      isActive: false,
      startPoint: null,
      currentPoint: null,
    }));

    if (longPressTimeoutRef.current) {
      clearTimeout(longPressTimeoutRef.current);
    }
  }, [gestureState, getDistance, getAngle, getDirection, handlers, swipeThreshold, panThreshold, doubleTapDelay]);

  const bind = useCallback(() => ({
    onTouchStart: (e: TouchEvent) => {
      e.preventDefault();
      const touch = e.touches[0];
      const point = { x: touch.clientX, y: touch.clientY };
      handleStart(point, Array.from(e.touches));
    },
    onTouchMove: (e: TouchEvent) => {
      e.preventDefault();
      const center = getTouchCenter(Array.from(e.touches));
      handleMove(center, Array.from(e.touches));
    },
    onTouchEnd: (e: TouchEvent) => {
      e.preventDefault();
      if (e.changedTouches.length > 0) {
        const touch = e.changedTouches[0];
        const point = { x: touch.clientX, y: touch.clientY };
        handleEnd(point);
      }
    },
    onMouseDown: (e: MouseEvent) => {
      const point = { x: e.clientX, y: e.clientY };
      handleStart(point);
    },
    onMouseMove: (e: MouseEvent) => {
      const point = { x: e.clientX, y: e.clientY };
      handleMove(point);
    },
    onMouseUp: (e: MouseEvent) => {
      const point = { x: e.clientX, y: e.clientY };
      handleEnd(point);
    },
  }), [handleStart, handleMove, handleEnd, getTouchCenter]);

  useEffect(() => {
    return () => {
      if (longPressTimeoutRef.current) {
        clearTimeout(longPressTimeoutRef.current);
      }
    };
  }, []);

  return { gestureState, bind };
}