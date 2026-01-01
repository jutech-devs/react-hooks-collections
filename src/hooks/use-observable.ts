import { useState, useEffect, useCallback, useRef } from 'react';

type Observer<T> = (value: T) => void;
type Unsubscribe = () => void;

interface Observable<T> {
  subscribe: (observer: Observer<T>) => Unsubscribe;
  next: (value: T) => void;
  map: <U>(fn: (value: T) => U) => Observable<U>;
  filter: (predicate: (value: T) => boolean) => Observable<T>;
  debounce: (ms: number) => Observable<T>;
  distinctUntilChanged: (compareFn?: (a: T, b: T) => boolean) => Observable<T>;
  scan: <U>(accumulator: (acc: U, value: T) => U, seed: U) => Observable<U>;
  combineLatest: <U>(other: Observable<U>) => Observable<[T, U]>;
}

class ObservableImpl<T> implements Observable<T> {
  private observers: Observer<T>[] = [];
  private lastValue?: T;
  private hasValue = false;

  subscribe(observer: Observer<T>): Unsubscribe {
    this.observers.push(observer);
    
    // Emit last value if available
    if (this.hasValue && this.lastValue !== undefined) {
      observer(this.lastValue);
    }

    return () => {
      const index = this.observers.indexOf(observer);
      if (index > -1) {
        this.observers.splice(index, 1);
      }
    };
  }

  next(value: T): void {
    this.lastValue = value;
    this.hasValue = true;
    this.observers.forEach(observer => observer(value));
  }

  map<U>(fn: (value: T) => U): Observable<U> {
    const mapped = new ObservableImpl<U>();
    this.subscribe(value => mapped.next(fn(value)));
    return mapped;
  }

  filter(predicate: (value: T) => boolean): Observable<T> {
    const filtered = new ObservableImpl<T>();
    this.subscribe(value => {
      if (predicate(value)) {
        filtered.next(value);
      }
    });
    return filtered;
  }

  debounce(ms: number): Observable<T> {
    const debounced = new ObservableImpl<T>();
    let timeoutId: number;
    
    this.subscribe(value => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => debounced.next(value), ms);
    });
    
    return debounced;
  }

  distinctUntilChanged(compareFn?: (a: T, b: T) => boolean): Observable<T> {
    const distinct = new ObservableImpl<T>();
    let hasLastValue = false;
    let lastValue: T;
    
    const compare = compareFn || ((a, b) => a === b);
    
    this.subscribe(value => {
      if (!hasLastValue || !compare(lastValue, value)) {
        lastValue = value;
        hasLastValue = true;
        distinct.next(value);
      }
    });
    
    return distinct;
  }

  scan<U>(accumulator: (acc: U, value: T) => U, seed: U): Observable<U> {
    const scanned = new ObservableImpl<U>();
    let acc = seed;
    
    this.subscribe(value => {
      acc = accumulator(acc, value);
      scanned.next(acc);
    });
    
    return scanned;
  }

  combineLatest<U>(other: Observable<U>): Observable<[T, U]> {
    const combined = new ObservableImpl<[T, U]>();
    let hasThis = false;
    let hasOther = false;
    let thisValue: T;
    let otherValue: U;
    
    const emit = () => {
      if (hasThis && hasOther) {
        combined.next([thisValue, otherValue]);
      }
    };
    
    this.subscribe(value => {
      thisValue = value;
      hasThis = true;
      emit();
    });
    
    other.subscribe(value => {
      otherValue = value;
      hasOther = true;
      emit();
    });
    
    return combined;
  }
}

interface UseObservableReturn<T> {
  value: T | undefined;
  observable: Observable<T>;
  next: (value: T) => void;
  error: Error | null;
}

export function useObservable<T>(initialValue?: T): UseObservableReturn<T> {
  const observableRef = useRef<ObservableImpl<T>>();
  const [value, setValue] = useState<T | undefined>(initialValue);
  const [error, setError] = useState<Error | null>(null);

  if (!observableRef.current) {
    observableRef.current = new ObservableImpl<T>();
  }

  useEffect(() => {
    const unsubscribe = observableRef.current!.subscribe(newValue => {
      try {
        setValue(newValue);
        setError(null);
      } catch (err) {
        setError(err as Error);
      }
    });

    return unsubscribe;
  }, []);

  const next = useCallback((newValue: T) => {
    observableRef.current!.next(newValue);
  }, []);

  return {
    value,
    observable: observableRef.current,
    next,
    error,
  };
}

// Factory function for creating observables
export function createObservable<T>(initialValue?: T): Observable<T> {
  const observable = new ObservableImpl<T>();
  if (initialValue !== undefined) {
    observable.next(initialValue);
  }
  return observable;
}