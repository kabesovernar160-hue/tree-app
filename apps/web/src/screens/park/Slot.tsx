import { motion } from 'framer-motion';
import type { TreeDto } from '@tree/shared';
import { TreeArt } from '../../art/TreeArt';
import { SoilPatch } from '../../scene/SoilPatch';
import { CoinIcon, DropIcon, PlusIcon } from '../../ui/icons';
import css from './Park.module.css';

/** Высота верхушки рисунка (доля от высоты viewBox) для каждой стадии — чтобы капля висела над кроной */
const TOP = [0.16, 0.26, 0.5, 0.72, 0.98];

export function TreeSlot({ tree, justPlanted, onOpen }: { tree: TreeDto; justPlanted: boolean; onOpen: () => void }) {
  const artW = 190;
  const bubbleBottom = artW * 1.2 * TOP[tree.stage] + 6;
  return (
    <motion.button className={css.slot} onClick={onOpen} whileTap={{ scale: 0.95 }} aria-label={tree.name}>
      <div className={css.art}>
        <motion.div
          initial={justPlanted ? { scale: 0, y: 20 } : false}
          animate={{ scale: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 260, damping: 14, delay: 0.1 }}
          style={{ width: artW, transformOrigin: '50% 100%' }}
        >
          <TreeArt species={tree.species} stage={tree.stage} water={tree.water} swayPhase={tree.slotIndex} />
        </motion.div>
        <motion.div
          className={css.bubble}
          data-thirsty={tree.thirsty}
          style={{ bottom: bubbleBottom }}
          animate={tree.thirsty ? { y: [0, -5, 0], scale: [1, 1.08, 1] } : { y: [0, -3, 0] }}
          transition={{ duration: tree.thirsty ? 1.1 : 3, repeat: Infinity, ease: 'easeInOut', delay: tree.slotIndex * 0.3 }}
        >
          <DropIcon size={18} level={tree.water / 100} />
          {tree.thirsty ? <b>Пить!</b> : <span>{tree.water}%</span>}
        </motion.div>
      </div>
      <div className={css.soil}><SoilPatch /></div>
      <div className={css.nameTag}>
        <b>{tree.name}</b>
        <span>{tree.stageName}</span>
        {tree.incomePerHour > 0 && <i className={css.income}><CoinIcon size={13} /> +{tree.incomePerHour}/ч</i>}
      </div>
    </motion.button>
  );
}

export function EmptySlot({ index, onPlant }: { index: number; onPlant: () => void }) {
  return (
    <motion.button className={css.slot} onClick={onPlant} whileTap={{ scale: 0.95 }} aria-label="Посадить дерево">
      <div className={css.art}>
        <motion.div className={css.plus}
          animate={{ scale: [1, 1.1, 1], y: [0, -4, 0] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut', delay: index * 0.25 }}>
          <PlusIcon size={30} />
        </motion.div>
      </div>
      <div className={css.soil}><SoilPatch empty /></div>
      <div className={`${css.nameTag} ${css.nameTagEmpty}`}>
        <b>Свободно</b>
        <span>Посадить</span>
      </div>
    </motion.button>
  );
}
