import { motion, type HTMLMotionProps } from 'framer-motion';
import type { ReactNode } from 'react';
import { haptic } from '../telegram';
import css from './Button.module.css';

type Variant = 'primary' | 'water' | 'ghost' | 'soft';

interface Props extends Omit<HTMLMotionProps<'button'>, 'children'> {
  variant?: Variant;
  size?: 'm' | 'l';
  block?: boolean;
  children: ReactNode;
}

/** «Пухлая» кнопка с тёмной нижней гранью и пружинным нажатием */
export function Button({ variant = 'primary', size = 'm', block, className, onClick, disabled, children, ...rest }: Props) {
  return (
    <motion.button
      whileTap={disabled ? undefined : { scale: 0.96, y: 2 }}
      transition={{ type: 'spring', stiffness: 500, damping: 25 }}
      className={[css.btn, css[variant], css[size], block && css.block, className].filter(Boolean).join(' ')}
      disabled={disabled}
      onClick={(e) => {
        if (disabled) return;
        haptic.tap();
        onClick?.(e);
      }}
      {...rest}
    >
      {children}
    </motion.button>
  );
}
