import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { motion, MotionConfig, useReducedMotion } from "motion/react";
import { useRouterState } from "@tanstack/react-router";

const ReducedContext = createContext(false);
export const useQuietMotion = () => useContext(ReducedContext);

export function MotionSystem({ children }: { children: ReactNode }) {
  const osReduced = useReducedMotion();
  const [appReduced, setAppReduced] = useState(false);
  useEffect(() => {
    const update = () => setAppReduced(document.documentElement.classList.contains("reduce-motion"));
    update();
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);
  const reduced = Boolean(osReduced || appReduced);
  return <ReducedContext.Provider value={reduced}><MotionConfig reducedMotion={reduced ? "always" : "never"} transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}>{children}</MotionConfig></ReducedContext.Provider>;
}

export function PageTransition({ children }: { children: ReactNode }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const reduced = useQuietMotion();
  // Entrance only: outgoing routes never remain mounted or intercept clicks.
  return <motion.div key={path} initial={reduced ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduced ? 0 : 0.32 }}>{children}</motion.div>;
}

export function Reveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const reduced = useQuietMotion();
  return <motion.div className={className} initial={reduced ? false : { opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.1 }} transition={{ delay: reduced ? 0 : delay, duration: reduced ? 0 : 0.5 }}>{children}</motion.div>;
}