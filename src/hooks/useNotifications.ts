import { useCallback, useState } from 'react';
import type { ToastNotification } from '../types/security';

export function useNotifications() {
  const [notifications, setNotifications] = useState<ToastNotification[]>([]);

  const dismiss = useCallback((id: string) => {
    setNotifications((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const notify = useCallback(
    (type: ToastNotification['type'], title: string, message: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setNotifications((prev) => [...prev.slice(-3), { id, type, title, message }]);
      window.setTimeout(() => {
        setNotifications((prev) => prev.filter((item) => item.id !== id));
      }, 5200);
    },
    []
  );

  return { notifications, notify, dismiss };
}
