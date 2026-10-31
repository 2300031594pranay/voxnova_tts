import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Button } from "@/components/ui/button";
import { claimIntro, introDuration } from "@/lib/motion-policy";
import { useQuietMotion } from "./MotionSystem";
import { SignalCanvas } from "./SignalCanvas";

export function BrandIntro() {
  const [visible, setVisible] = useState(false);
  const reduced = useQuietMotion();
  useEffect(() => {
    if (claimIntro(sessionStorage)) setVisible(true);
  }, []);
  useEffect(() => {
    if (!visible) return;
    const timer = window.setTimeout(() => setVisible(false), introDuration(reduced));
    return () => clearTimeout(timer);
  }, [visible, reduced]);
  return <AnimatePresence>{visible && (
    <motion.div className="brand-intro" role="dialog" aria-label="Welcome to VOXNOVA" aria-modal="false" initial={{ opacity: 1 }} exit={{ opacity: 0, scale: reduced ? 1 : 1.04 }} transition={{ duration: reduced ? 0.12 : 0.55 }}>
      <motion.div className="intro-signal" initial={{ opacity: 0, scaleX: 0.15 }} animate={{ opacity: [0, 1, 1, 0.4], scaleX: [0.15, 1, 1, 1.45] }} transition={{ duration: reduced ? 0 : 3.6, times: [0, 0.3, 0.8, 1] }}><SignalCanvas intro className="h-full w-full" /></motion.div>
      <div className="intro-identity">
        <h1 className="intro-title" aria-label="VOXNOVA">{"VOXNOVA".split("").map((letter, i) => <motion.span aria-hidden key={i} initial={reduced ? false : { opacity: 0, y: 18, filter: "blur(8px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={{ delay: reduced ? 0 : 1.05 + i * 0.075, duration: 0.65 }}>{letter}</motion.span>)}</h1>
        <motion.p className="intro-fullform" initial={reduced ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: reduced ? 0 : 1.9 }}>Voice Experience and Language Intelligence Assistant</motion.p>
        <motion.p className="intro-tagline" initial={reduced ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: reduced ? 0 : 2.35 }}>Next-Generation Intelligent Speech System</motion.p>
      </div>
      <Button variant="ghost" className="intro-skip" onClick={() => setVisible(false)}>Skip intro</Button>
    </motion.div>
  )}</AnimatePresence>;
}