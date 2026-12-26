import type React from "react";
import { useCallback, useRef } from "react";

export const IME_POST_COMPOSITION_GUARD_MS = 120;

export interface ImeKeyboardEventLike {
  key?: string;
  keyCode?: number;
  which?: number;
  isComposing?: boolean;
  nativeEvent?: {
    isComposing?: boolean;
    keyCode?: number;
    which?: number;
  };
}

export function isImeKeyEvent(event?: ImeKeyboardEventLike | null): boolean {
  if (!event) return false;
  return Boolean(
    event.isComposing ||
      event.nativeEvent?.isComposing ||
      event.keyCode === 229 ||
      event.nativeEvent?.keyCode === 229 ||
      event.which === 229 ||
      event.key === "Process",
  );
}

export function useImeGuard(graceMs = IME_POST_COMPOSITION_GUARD_MS) {
  const composingRef = useRef(false);
  const lastEndedAtRef = useRef(Number.NEGATIVE_INFINITY);

  const onCompositionStart = useCallback(() => {
    composingRef.current = true;
  }, []);

  const onCompositionEnd = useCallback(() => {
    composingRef.current = false;
    lastEndedAtRef.current = Date.now();
  }, []);

  const onBlur = useCallback(() => {
    composingRef.current = false;
  }, []);

  const isComposing = useCallback(
    (event?: ImeKeyboardEventLike | React.KeyboardEvent<HTMLElement> | null) => {
      const elapsed = Date.now() - lastEndedAtRef.current;
      return (
        composingRef.current ||
        isImeKeyEvent(event) ||
        (elapsed >= 0 && elapsed < graceMs)
      );
    },
    [graceMs],
  );

  return {
    imeProps: {
      onCompositionStart,
      onCompositionEnd,
      onBlur,
    },
    isComposing,
  };
}
