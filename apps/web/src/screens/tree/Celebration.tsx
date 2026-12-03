import { AnimatePresence, motion } from 'framer-motion';
import { useEffect } from 'react';
import type { TreeDto } from '@tree/shared';
import { TreeArt } from '../../art/TreeArt';
import { Button } from '../../ui/Button';

const COLORS = ['#7BD15A', '#FFD166', '#FF8FA3', '#4FB3FF', '#FF9F43', '#A3DC7E'];

/** Полноэкранное «Новая стадия!» с конфетти-листиками */
export function Celebration({ tree, onClose }: { tree: TreeDto | null; onClose: () => void }) {
  useEffect(() => {
    if (!tree) return;
    const id = setTimeout(onClose, 4500);
    return () => clearTimeout(id);
  }, [tree, onClose]);

  return (
    <AnimatePresence>
      {tree && (
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          onClick={onClose}
          style={{
            position: 'fixed', inset: 0, zIndex: 60, background: 'var(--overlay)', backdropFilter: 'blur(6px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24,
          }}
        >
          {Array.from({ length: 28 }, (_, i) => (
            <motion.div key={i}
              initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
              animate={{ x: Math.cos(i * 1.3) * (120 + (i % 5) * 30), y: [0, -160 - (i % 4) * 40, 380], rotate: 360 + i * 40, opacity: [1, 1, 0] }}
              transition={{ duration: 2.2, ease: 'easeOut', delay: (i % 6) * 0.03 }}
              style={{ position: 'absolute', left: '50%', top: '45%', width: 12, height: 8, borderRadius: '8px 0', background: COLORS[i % COLORS.length] }}
            />
          ))}
          <motion.div
            initial={{ scale: 0.6, y: 40 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.8, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 260, damping: 18 }}
            onClick={(e) => e.stopPropagation()}
            style={{ background: 'var(--surface)', borderRadius: 32, padding: '22px 22px 18px', width: '100%', maxWidth: 340, textAlign: 'center', boxShadow: 'var(--shadow-strong)' }}
          >
            <div style={{ fontSize: 14, fontWeight: 800, color: 'var(--accent)', letterSpacing: 1, textTransform: 'uppercase' }}>Новая стадия!</div>
            <div style={{
              margin: '10px 0 0', height: 190, borderRadius: 22, overflow: 'hidden', display: 'flex', alignItems: 'flex-end', justifyContent: 'center',
              background: 'linear-gradient(180deg, #9ad6f7 0%, #dff4fd 74%, #8ccf6c 74%, #6db54d 100%)',
            }}>
              <div style={{ width: tree.stage >= 5 ? 150 : 190, marginBottom: 14 }}>
                <TreeArt species={tree.species} stage={tree.stage} seed={tree.id} />
              </div>
            </div>
            <h2 style={{ fontSize: 26, fontWeight: 900, marginTop: 4 }}>{tree.stageName}</h2>
            <p style={{ color: 'var(--text-muted)', margin: '6px 0 16px' }}>«{tree.name}» растёт. Так держать!</p>
            <Button block onClick={onClose}>Ура!</Button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
