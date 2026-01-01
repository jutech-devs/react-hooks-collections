import { useState, useRef, useCallback, useEffect } from 'react';

interface UseHoverReturn<T extends HTMLElement> {
  isHovered: boolean;
  ref: React.RefObject<T>;
}

export function useHover<T extends HTMLElement = HTMLElement>(): UseHoverReturn<T> {
  const [isHovered, setIsHovered] = useState(false);
  const ref = useRef<T>(null);

  const handleMouseEnter = useCallback(() => setIsHovered(true), []);
  const handleMouseLeave = useCallback(() => setIsHovered(false), []);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    element.addEventListener('mouseenter', handleMouseEnter);
    element.addEventListener('mouseleave', handleMouseLeave);

    return () => {
      element.removeEventListener('mouseenter', handleMouseEnter);
      element.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, [handleMouseEnter, handleMouseLeave]);

  return { isHovered, ref };
}