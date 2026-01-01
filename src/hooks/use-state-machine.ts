import { useState, useCallback, useMemo } from 'react';

type StateValue = string | number | symbol;
type EventType = string | { type: string; [key: string]: any };

interface StateNode<TContext = any> {
  on?: Record<string, string | TransitionConfig<TContext>>;
  entry?: Action<TContext>[];
  exit?: Action<TContext>[];
  always?: Array<{ target: string; cond?: Guard<TContext> }>;
}

interface TransitionConfig<TContext = any> {
  target: string;
  cond?: Guard<TContext>;
  actions?: Action<TContext>[];
}

type Action<TContext = any> = (context: TContext, event: any) => TContext | void;
type Guard<TContext = any> = (context: TContext, event: any) => boolean;

interface MachineConfig<TContext = any> {
  id: string;
  initial: string;
  context?: TContext;
  states: Record<string, StateNode<TContext>>;
}

interface UseStateMachineReturn<TContext = any> {
  state: string;
  context: TContext;
  send: (event: EventType) => void;
  can: (event: string) => boolean;
  matches: (state: string) => boolean;
}

export function useStateMachine<TContext = any>(
  config: MachineConfig<TContext>
): UseStateMachineReturn<TContext> {
  const [currentState, setCurrentState] = useState(config.initial);
  const [context, setContext] = useState<TContext>(config.context || ({} as TContext));

  const machine = useMemo(() => {
    const executeActions = (actions: Action<TContext>[] = [], ctx: TContext, event: any): TContext => {
      return actions.reduce((acc, action) => {
        const result = action(acc, event);
        return result !== undefined ? result : acc;
      }, ctx);
    };

    const canTransition = (from: string, eventType: string, ctx: TContext, event: any): boolean => {
      const stateNode = config.states[from];
      if (!stateNode?.on) return false;

      const transition = stateNode.on[eventType];
      if (!transition) return false;

      if (typeof transition === 'string') return true;
      
      return transition.cond ? transition.cond(ctx, event) : true;
    };

    const transition = (from: string, event: any): { state: string; context: TContext } => {
      const eventType = typeof event === 'string' ? event : event.type;
      const stateNode = config.states[from];
      
      if (!stateNode?.on) return { state: from, context };

      const transitionConfig = stateNode.on[eventType];
      if (!transitionConfig) return { state: from, context };

      const targetState = typeof transitionConfig === 'string' 
        ? transitionConfig 
        : transitionConfig.target;

      const guard = typeof transitionConfig === 'object' ? transitionConfig.cond : undefined;
      if (guard && !guard(context, event)) {
        return { state: from, context };
      }

      let newContext = context;

      // Execute exit actions
      if (stateNode.exit) {
        newContext = executeActions(stateNode.exit, newContext, event);
      }

      // Execute transition actions
      if (typeof transitionConfig === 'object' && transitionConfig.actions) {
        newContext = executeActions(transitionConfig.actions, newContext, event);
      }

      // Execute entry actions
      const targetStateNode = config.states[targetState];
      if (targetStateNode?.entry) {
        newContext = executeActions(targetStateNode.entry, newContext, event);
      }

      return { state: targetState, context: newContext };
    };

    const checkAlwaysTransitions = (state: string, ctx: TContext): { state: string; context: TContext } => {
      const stateNode = config.states[state];
      if (!stateNode?.always) return { state, context: ctx };

      for (const alwaysTransition of stateNode.always) {
        if (!alwaysTransition.cond || alwaysTransition.cond(ctx, null)) {
          return { state: alwaysTransition.target, context: ctx };
        }
      }

      return { state, context: ctx };
    };

    return { canTransition, transition, checkAlwaysTransitions };
  }, [config, context]);

  const send = useCallback((event: EventType) => {
    const result = machine.transition(currentState, event);
    const finalResult = machine.checkAlwaysTransitions(result.state, result.context);
    
    setCurrentState(finalResult.state);
    setContext(finalResult.context);
  }, [currentState, machine]);

  const can = useCallback((eventType: string) => {
    return machine.canTransition(currentState, eventType, context, { type: eventType });
  }, [currentState, context, machine]);

  const matches = useCallback((state: string) => {
    return currentState === state;
  }, [currentState]);

  return {
    state: currentState,
    context,
    send,
    can,
    matches,
  };
}