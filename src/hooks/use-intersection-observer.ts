import { useState, useEffect, useRef } from 'react';

interface UseIntersectionObserverOptions {
  threshold?: number | number[];
  root?: Element | null;
  rootMargin?: string;
  freezeOnceVisible?: boolean;
}

export function useIntersectionObserver(
  options: UseIntersectionObserverOptions = {}
) {
  const {
    threshold = 0,
    root = null,
    rootMargin = '0%',
    freezeOnceVisible = false,
  } = options;

  const [entry, setEntry] = useState<IntersectionObserverEntry>();
  const [node, setNode] = useState<Element | null>(null);
  const observer = useRef<IntersectionObserver | null>(null);

  const frozen = entry?.isIntersecting && freezeOnceVisible;

  useEffect(() => {
    if (observer.current) observer.current.disconnect();
    observer.current = null;

    if (frozen || !node) return;

    observer.current = new IntersectionObserver(
      ([entry]) => setEntry(entry),
      { threshold, root, rootMargin }
    );

    observer.current.observe(node);

    return () => observer.current?.disconnect();
  }, [node, JSON.stringify(threshold), root, rootMargin, frozen]);

  const previousY = useRef<number>();
  const previousRatio = useRef<number>();

  useEffect(() => {
    if (entry && entry.boundingClientRect) {
      const currentY = entry.boundingClientRect.y;
      const currentRatio = entry.intersectionRatio;
      const isIntersecting = entry.isIntersecting;

      if (currentY < (previousY.current ?? 0)) {
        if (currentRatio > (previousRatio.current ?? 0) && isIntersecting) {
          entry.isIntersecting && setEntry({ ...entry, isIntersecting: true });
        } else {
          setEntry({ ...entry, isIntersecting: false });
        }
      }

      previousY.current = currentY;
      previousRatio.current = currentRatio;
    }
  }, [entry]);

  return [setNode, entry] as const;
}