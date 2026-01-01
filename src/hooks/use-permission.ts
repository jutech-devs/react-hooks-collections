import { useState, useEffect } from 'react';

type PermissionName = 
  | 'geolocation'
  | 'notifications'
  | 'camera'
  | 'microphone'
  | 'background-sync'
  | 'persistent-storage';

type PermissionState = 'granted' | 'denied' | 'prompt' | 'unsupported';

interface UsePermissionReturn {
  state: PermissionState;
  supported: boolean;
  request: () => Promise<PermissionState>;
}

export function usePermission(name: PermissionName): UsePermissionReturn {
  const [state, setState] = useState<PermissionState>('unsupported');
  const [supported, setSupported] = useState(false);

  useEffect(() => {
    if (!navigator.permissions) {
      setSupported(false);
      setState('unsupported');
      return;
    }

    setSupported(true);

    const checkPermission = async () => {
      try {
        const permission = await navigator.permissions.query({ name: name as any });
        setState(permission.state as PermissionState);

        const handleChange = () => {
          setState(permission.state as PermissionState);
        };

        permission.addEventListener('change', handleChange);

        return () => {
          permission.removeEventListener('change', handleChange);
        };
      } catch (error) {
        setState('unsupported');
      }
    };

    checkPermission();
  }, [name]);

  const request = async (): Promise<PermissionState> => {
    if (!supported) return 'unsupported';

    try {
      let result: PermissionState = 'denied';

      switch (name) {
        case 'geolocation':
          await new Promise<void>((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(
              () => {
                result = 'granted';
                resolve();
              },
              () => {
                result = 'denied';
                reject();
              }
            );
          });
          break;

        case 'notifications':
          const notificationResult = await Notification.requestPermission();
          result = notificationResult as PermissionState;
          break;

        case 'camera':
        case 'microphone':
          try {
            const constraints = name === 'camera' 
              ? { video: true } 
              : { audio: true };
            
            const stream = await navigator.mediaDevices.getUserMedia(constraints);
            stream.getTracks().forEach(track => track.stop());
            result = 'granted';
          } catch {
            result = 'denied';
          }
          break;

        default:
          result = 'unsupported';
      }

      setState(result);
      return result;
    } catch {
      setState('denied');
      return 'denied';
    }
  };

  return { state, supported, request };
}