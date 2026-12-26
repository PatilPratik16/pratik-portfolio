import { createContext, useCallback, useContext, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

const ToastContext = createContext(() => {});

/** `quiet` is the plain version used in the private inbox; it shows at the top, clear of the reply box. */
export function ToastProvider({ children, quiet = false }) {
  const [message, setMessage] = useState(null);
  const timer = useRef();

  const show = useCallback((text) => {
    clearTimeout(timer.current);
    setMessage(text);
    timer.current = setTimeout(() => setMessage(null), 2400);
  }, []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div aria-live="polite" className={`pointer-events-none fixed inset-x-0 z-[70] flex justify-center px-4 ${quiet ? "top-4" : "bottom-6"}`}>
        <AnimatePresence>
          {message && (
            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8 }}
              className={
                quiet
                  ? "rounded-xl bg-inverse px-4 py-2.5 text-sm font-medium text-on-inverse shadow-lg wrap-anywhere"
                  : "rounded-lg border-[2.5px] border-ink bg-yellow px-5 py-2.5 font-mono text-sm font-bold text-ink shadow-brutal"
              }
            >
              {message}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useToast = () => useContext(ToastContext);
