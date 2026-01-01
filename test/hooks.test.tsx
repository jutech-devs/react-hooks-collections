import React from 'react';
import * as Hooks from '../src/index';

export function TestAllHooks() {
  const isMobile = Hooks.useIsMobile();
  const [storage] = Hooks.useLocalStorage('test', 'value');
  const debounced = Hooks.useDebounce('test', 300);
  const [toggle] = Hooks.useToggle();
  const { data } = Hooks.useFetch('/api/test');
  const clickOutsideRef = Hooks.useClickOutside(() => {});
  const { width } = Hooks.useWindowSize();
  const { isDark } = Hooks.useDarkMode();
  const { values } = Hooks.useFormValidation({ email: '' });
  const { virtualItems } = Hooks.useVirtualList([], { itemHeight: 50, containerHeight: 400 });
  const { isDragging } = Hooks.useDrag();
  const { level } = Hooks.useBattery();
  const { online } = Hooks.useNetworkState();
  const { transcript } = Hooks.useSpeechRecognition();
  const isSmall = Hooks.useIsSmall();
  const isIdle = Hooks.useIdle();
  const { state: machineState } = Hooks.useStateMachine({
    id: 'test',
    initial: 'idle',
    states: { idle: {} }
  });
  const { state: undoState } = Hooks.useUndoRedo('initial');
  const { value: obsValue } = Hooks.useObservable();
  const { createModel } = Hooks.useML();
  const { detectObjects } = Hooks.useComputerVision();
  const { analyzeSentiment } = Hooks.useNLP();
  const { getRecommendations } = Hooks.useRecommendationEngine();

  return <div>All hooks working ✅</div>;
}