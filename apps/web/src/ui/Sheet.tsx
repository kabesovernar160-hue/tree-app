import { AnimatePresence, motion, type PanInfo } from 'framer-motion';
import { useEffect, type ReactNode } from 'react';
import { showBackButton } from '../telegram';
import css from './Sheet.module.css';

interface Props {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
}

/** Шторка снизу. Закрывается свайпом вниз, тапом по фону и кнопкой «Назад» Telegram. */
export function Sheet({ open, onClose, title, children }: Props) {
  useEffect(() => (open ? showBackButton(onClose) : undefined), [open, onClose]);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 120 || info.velocity.y > 600) onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div className={css.overlay} onClick={onClose}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
          <motion.div
            className={css.sheet}
            role="dialog"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 36 }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.05, bottom: 0.6 }}
            onDragEnd={onDragEnd}
          >
            <div className={css.handle} />
            {title && <h2 className={css.title}>{title}</h2>}
            <div className={css.body}>{children}</div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
