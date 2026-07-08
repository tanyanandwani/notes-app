import { useEffect, useState } from "react";

// "Basic detection is fine" per the brief — the browser's online/offline
// events are the standard, zero-dependency way to do this. It won't catch
// every edge case (e.g. wifi connected but no internet), but it correctly
// covers airplane mode / wifi off, which is the common real case.
export function useOnlineStatus(): boolean {
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, []);

  return isOnline;
}
