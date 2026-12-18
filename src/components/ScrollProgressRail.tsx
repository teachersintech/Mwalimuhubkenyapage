import { motion, useReducedMotion, useScroll, useSpring } from 'motion/react';

export function ScrollProgressRail() {
  const shouldReduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });

  if (shouldReduceMotion) return null;

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX, transformOrigin: '0% 50%' }}
      className="fixed top-0 inset-x-0 h-[3px] z-50 bg-gradient-to-r from-[#102B55] via-[#2563EB] to-[#E5A00D] pointer-events-none"
    />
  );
}
