import { useEffect, type RefObject } from 'react';

/** Keeps the page from scrolling under a finger that is drawing, also where touch-action is not understood. */
export function useStillPage(ref: RefObject<Element | null>) {
  useEffect(() => {
    const el = ref.current;
    const stop = (e: Event) => {
      if (e.cancelable) e.preventDefault();
    };
    el?.addEventListener('touchmove', stop, { passive: false });
    return () => el?.removeEventListener('touchmove', stop);
  }, [ref]);
}
