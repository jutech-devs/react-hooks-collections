import { useState, useRef, useCallback, useEffect } from 'react';

interface UseWorkerReturn<T, R> {
  data: R | null;
  error: string | null;
  loading: boolean;
  postMessage: (data: T) => void;
  terminate: () => void;
}

export function useWorker<T = any, R = any>(
  workerFunction: (data: T) => R | Promise<R>
): UseWorkerReturn<T, R> {
  const [data, setData] = useState<R | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const workerRef = useRef<Worker | null>(null);

  const createWorker = useCallback(() => {
    const workerScript = `
      self.onmessage = async function(e) {
        try {
          const result = await (${workerFunction.toString()})(e.data);
          self.postMessage({ type: 'success', data: result });
        } catch (error) {
          self.postMessage({ type: 'error', error: error.message });
        }
      };
    `;

    const blob = new Blob([workerScript], { type: 'application/javascript' });
    const workerUrl = URL.createObjectURL(blob);
    
    workerRef.current = new Worker(workerUrl);
    
    workerRef.current.onmessage = (e) => {
      const { type, data: result, error: errorMsg } = e.data;
      
      setLoading(false);
      
      if (type === 'success') {
        setData(result);
        setError(null);
      } else if (type === 'error') {
        setError(errorMsg);
        setData(null);
      }
    };

    workerRef.current.onerror = (error) => {
      setLoading(false);
      setError(error.message);
    };

    return () => {
      URL.revokeObjectURL(workerUrl);
    };
  }, [workerFunction]);

  const postMessage = useCallback((messageData: T) => {
    if (!workerRef.current) {
      createWorker();
    }
    
    setLoading(true);
    setError(null);
    workerRef.current?.postMessage(messageData);
  }, [createWorker]);

  const terminate = useCallback(() => {
    if (workerRef.current) {
      workerRef.current.terminate();
      workerRef.current = null;
      setLoading(false);
      setData(null);
      setError(null);
    }
  }, []);

  useEffect(() => {
    return () => {
      terminate();
    };
  }, [terminate]);

  return { data, error, loading, postMessage, terminate };
}