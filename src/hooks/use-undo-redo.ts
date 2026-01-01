import { useState, useCallback, useMemo } from 'react';

interface HistoryNode<T> {
  state: T;
  timestamp: number;
  action?: string;
  parent?: HistoryNode<T>;
  children: HistoryNode<T>[];
}

interface UseUndoRedoReturn<T> {
  state: T;
  canUndo: boolean;
  canRedo: boolean;
  undo: () => void;
  redo: () => void;
  setState: (newState: T | ((prev: T) => T), action?: string) => void;
  history: HistoryNode<T>[];
  currentIndex: number;
  reset: (initialState: T) => void;
  jump: (index: number) => void;
  branch: () => HistoryNode<T>[];
  getSnapshot: () => { state: T; history: HistoryNode<T>[]; index: number };
  loadSnapshot: (snapshot: { state: T; history: HistoryNode<T>[]; index: number }) => void;
}

export function useUndoRedo<T>(
  initialState: T,
  maxHistorySize: number = 50
): UseUndoRedoReturn<T> {
  const [history, setHistory] = useState<HistoryNode<T>[]>(() => [{
    state: initialState,
    timestamp: Date.now(),
    children: [],
  }]);
  
  const [currentIndex, setCurrentIndex] = useState(0);

  const currentState = history[currentIndex]?.state || initialState;

  const setState = useCallback((
    newState: T | ((prev: T) => T),
    action?: string
  ) => {
    const resolvedState = typeof newState === 'function' 
      ? (newState as (prev: T) => T)(currentState)
      : newState;

    // Don't add to history if state hasn't changed
    if (JSON.stringify(resolvedState) === JSON.stringify(currentState)) {
      return;
    }

    setHistory(prev => {
      const newHistory = [...prev];
      const currentNode = newHistory[currentIndex];
      
      const newNode: HistoryNode<T> = {
        state: resolvedState,
        timestamp: Date.now(),
        action,
        parent: currentNode,
        children: [],
      };

      // Add as child to current node for branching
      if (currentNode) {
        currentNode.children.push(newNode);
      }

      // Trim history if it exceeds max size
      if (newHistory.length >= maxHistorySize) {
        newHistory.shift();
        setCurrentIndex(prev => Math.max(0, prev - 1));
      }

      newHistory.push(newNode);
      return newHistory;
    });

    setCurrentIndex(prev => Math.min(prev + 1, maxHistorySize - 1));
  }, [currentState, currentIndex, maxHistorySize]);

  const undo = useCallback(() => {
    if (currentIndex > 0) {
      setCurrentIndex(prev => prev - 1);
    }
  }, [currentIndex]);

  const redo = useCallback(() => {
    if (currentIndex < history.length - 1) {
      setCurrentIndex(prev => prev + 1);
    }
  }, [currentIndex, history.length]);

  const jump = useCallback((index: number) => {
    if (index >= 0 && index < history.length) {
      setCurrentIndex(index);
    }
  }, [history.length]);

  const reset = useCallback((newInitialState: T) => {
    setHistory([{
      state: newInitialState,
      timestamp: Date.now(),
      children: [],
    }]);
    setCurrentIndex(0);
  }, []);

  const branch = useCallback(() => {
    const currentNode = history[currentIndex];
    return currentNode?.children || [];
  }, [history, currentIndex]);

  const getSnapshot = useCallback(() => ({
    state: currentState,
    history: [...history],
    index: currentIndex,
  }), [currentState, history, currentIndex]);

  const loadSnapshot = useCallback((snapshot: {
    state: T;
    history: HistoryNode<T>[];
    index: number;
  }) => {
    setHistory(snapshot.history);
    setCurrentIndex(snapshot.index);
  }, []);

  const canUndo = currentIndex > 0;
  const canRedo = currentIndex < history.length - 1;

  return {
    state: currentState,
    canUndo,
    canRedo,
    undo,
    redo,
    setState,
    history,
    currentIndex,
    reset,
    jump,
    branch,
    getSnapshot,
    loadSnapshot,
  };
}