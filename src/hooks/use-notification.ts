import { useState, useCallback, useEffect } from 'react';

interface NotificationOptions {
  title: string;
  body?: string;
  icon?: string;
  badge?: string;
  tag?: string;
  requireInteraction?: boolean;
  silent?: boolean;
  vibrate?: number[];
  actions?: any[];
  onClick?: () => void;
  onClose?: () => void;
  onError?: (error: Event) => void;
}

interface UseNotificationReturn {
  permission: NotificationPermission;
  supported: boolean;
  requestPermission: () => Promise<NotificationPermission>;
  showNotification: (options: NotificationOptions) => Notification | null;
  closeAll: () => void;
}

export function useNotification(): UseNotificationReturn {
  const [permission, setPermission] = useState<NotificationPermission>('default');
  const [notifications, setNotifications] = useState<Notification[]>([]);

  const supported = 'Notification' in window;

  useEffect(() => {
    if (supported) {
      setPermission(Notification.permission);
    }
  }, [supported]);

  const requestPermission = useCallback(async (): Promise<NotificationPermission> => {
    if (!supported) return 'denied';

    try {
      const result = await Notification.requestPermission();
      setPermission(result);
      return result;
    } catch (error) {
      // Fallback for older browsers
      const result = await new Promise<NotificationPermission>((resolve) => {
        Notification.requestPermission(resolve);
      });
      setPermission(result);
      return result;
    }
  }, [supported]);

  const showNotification = useCallback((options: NotificationOptions): Notification | null => {
    if (!supported || permission !== 'granted') {
      return null;
    }

    const {
      title,
      body,
      icon,
      badge,
      tag,
      requireInteraction,
      silent,
      vibrate,
      actions,
      onClick,
      onClose,
      onError,
    } = options;

    try {
      const notificationOptions: any = {
        body,
        icon,
        badge,
        tag,
        requireInteraction,
        silent,
      };

      if (vibrate) {
        notificationOptions.vibrate = vibrate;
      }

      if (actions) {
        notificationOptions.actions = actions;
      }

      const notification = new Notification(title, notificationOptions);

      if (onClick) {
        notification.onclick = () => {
          onClick();
          notification.close();
        };
      }

      if (onClose) {
        notification.onclose = onClose;
      }

      if (onError) {
        notification.onerror = onError;
      }

      // Auto-close after 5 seconds if not requiring interaction
      if (!requireInteraction) {
        setTimeout(() => {
          notification.close();
        }, 5000);
      }

      setNotifications(prev => [...prev, notification]);

      // Remove from state when closed
      notification.onclose = () => {
        setNotifications(prev => prev.filter(n => n !== notification));
        onClose?.();
      };

      return notification;
    } catch (error) {
      console.error('Failed to show notification:', error);
      return null;
    }
  }, [supported, permission]);

  const closeAll = useCallback(() => {
    notifications.forEach(notification => {
      notification.close();
    });
    setNotifications([]);
  }, [notifications]);

  return {
    permission,
    supported,
    requestPermission,
    showNotification,
    closeAll,
  };
}