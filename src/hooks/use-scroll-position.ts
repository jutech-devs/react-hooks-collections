import { useState, useEffect, useRef } from 'react';

interface ScrollState {
  x: number;
  y: number;
  direction: 'up' | 'down' | 'left' | 'right' | null;
}

export function useScrollPosition(element?: React.RefObject<HTMLElement>) {
  const [scrollState, setScrollState] = useState<ScrollState>({
    x: 0,
    y: 0,
    direction: null,
  });

  const lastScrollTop = useRef(0);
  const lastScrollLeft = useRef(0);

  useEffect(() => {
    const targetElement = element?.current || window;
    
    const handleScroll = () => {
      const scrollTop = element?.current 
        ? element.current.scrollTop 
        : window.pageYOffset || document.documentElement.scrollTop;
      
      const scrollLeft = element?.current
        ? element.current.scrollLeft
        : window.pageXOffset || document.documentElement.scrollLeft;

      let direction: 'up' | 'down' | 'left' | 'right' | null = null;

      if (scrollTop > lastScrollTop.current) {
        direction = 'down';
      } else if (scrollTop < lastScrollTop.current) {
        direction = 'up';
      } else if (scrollLeft > lastScrollLeft.current) {
        direction = 'right';
      } else if (scrollLeft < lastScrollLeft.current) {
        direction = 'left';
      }

      setScrollState({
        x: scrollLeft,
        y: scrollTop,
        direction,
      });

      lastScrollTop.current = scrollTop;
      lastScrollLeft.current = scrollLeft;
    };

    targetElement.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      targetElement.removeEventListener('scroll', handleScroll);
    };
  }, [element]);

  return scrollState;
}