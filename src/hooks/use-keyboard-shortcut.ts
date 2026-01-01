import { useEffect, useCallback } from 'react';

type KeyboardEventHandler = (event: KeyboardEvent) => void;

interface UseKeyboardShortcutOptions {
  preventDefault?: boolean;
  stopPropagation?: boolean;
  enabled?: boolean;
}

export function useKeyboardShortcut(
  keys: string[],
  callback: KeyboardEventHandler,
  options: UseKeyboardShortcutOptions = {}
) {
  const { preventDefault = true, stopPropagation = true, enabled = true } = options;

  const handleKeyPress = useCallback(
    (event: KeyboardEvent) => {
      if (!enabled) return;

      const pressedKeys = [];

      if (event.ctrlKey) pressedKeys.push('ctrl');
      if (event.metaKey) pressedKeys.push('meta');
      if (event.shiftKey) pressedKeys.push('shift');
      if (event.altKey) pressedKeys.push('alt');

      const key = event.key.toLowerCase();
      if (['control', 'meta', 'shift', 'alt'].indexOf(key) === -1) {
        pressedKeys.push(key);
      }

      const keyString = pressedKeys.join('+');
      const targetKeys = keys.map(k => k.toLowerCase()).join('+');

      if (keyString === targetKeys) {
        if (preventDefault) event.preventDefault();
        if (stopPropagation) event.stopPropagation();
        callback(event);
      }
    },
    [keys, callback, preventDefault, stopPropagation, enabled]
  );

  useEffect(() => {
    document.addEventListener('keydown', handleKeyPress);
    return () => document.removeEventListener('keydown', handleKeyPress);
  }, [handleKeyPress]);
}