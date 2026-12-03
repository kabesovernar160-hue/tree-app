import { motion } from 'framer-motion';

/** Лейка наклоняется над деревом, из носика падают капли. Проигрывается ~1.6 с. */
export function WateringCan() {
  const drops = Array.from({ length: 9 }, (_, i) => i);
  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 5 }} aria-hidden>
      <motion.svg
        width="110" height="80" viewBox="0 0 110 80"
        style={{ position: 'absolute', right: '10%', top: '16%', transformOrigin: '70% 60%' }}
        initial={{ x: 60, opacity: 0, rotate: 0 }}
        animate={{ x: [60, 0, 0, 0, 60], opacity: [0, 1, 1, 1, 0], rotate: [0, -28, -32, -28, 0] }}
        transition={{ duration: 1.7, times: [0, 0.2, 0.5, 0.8, 1], ease: 'easeInOut' }}
      >
        <path d="M30 30 h46 a6 6 0 0 1 6 6 v30 a8 8 0 0 1 -8 8 h-42 a8 8 0 0 1 -8 -8 v-30 a6 6 0 0 1 6 -6 Z" fill="#5EB6F2" />
        <path d="M30 30 h46 a6 6 0 0 1 6 6 v6 h-58 v-6 a6 6 0 0 1 6 -6 Z" fill="#83CBFA" />
        <path d="M82 40 q20 -6 22 14" stroke="#3F95D2" strokeWidth="7" fill="none" strokeLinecap="round" />
        <path d="M24 44 L4 22" stroke="#3F95D2" strokeWidth="8" strokeLinecap="round" />
        <ellipse cx="3" cy="20" rx="6" ry="4" fill="#3F95D2" transform="rotate(-40 3 20)" />
        <rect x="40" y="46" width="22" height="6" rx="3" fill="#fff" opacity="0.45" />
      </motion.svg>
      {drops.map((i) => (
        <motion.div key={i}
          initial={{ opacity: 0, y: 0 }}
          animate={{ opacity: [0, 1, 1, 0], y: [0, 70, 150, 190] }}
          transition={{ duration: 0.75, delay: 0.45 + i * 0.09, ease: 'easeIn' }}
          style={{
            position: 'absolute', top: '30%', left: `${38 + ((i * 7) % 24)}%`, width: 9, height: 13,
            borderRadius: '50% 50% 50% 50% / 60% 60% 40% 40%', background: 'linear-gradient(180deg,#9ad8ff,#4FB3FF)',
          }} />
      ))}
    </div>
  );
}
