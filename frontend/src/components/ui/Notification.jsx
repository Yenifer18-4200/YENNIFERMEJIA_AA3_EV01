/** Temporary message for success or error results. It closes itself after a few seconds. */
import { useEffect, useRef } from 'react';

/**
 * @param {{ type: 'success' | 'error', message: string } | null} notice - Message to show.
 * @param {() => void} onClose - Called when the message must disappear.
 * @param {number} [duration] - Milliseconds before closing automatically.
 */
export default function Notification({ notice, onClose, duration = 4000 }) {
  // The latest onClose is kept in a ref so the timer is not restarted on every render.
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!notice) {
      return undefined;
    }
    const timer = setTimeout(() => onCloseRef.current(), duration);
    return () => clearTimeout(timer);
  }, [notice, duration]);

  if (!notice) {
    return null;
  }

  const style = notice.type === 'error' ? 'danger' : 'success';
  return (
    <div className={`alert alert-${style} d-flex justify-content-between`} role="alert">
      <span>{notice.message}</span>
      <button type="button" className="btn-close" aria-label="Close" onClick={onClose} />
    </div>
  );
}
