import { motion } from 'framer-motion';
import type { TreeDto } from '@tree/shared';
import { TreeArt, treeTopFraction } from '../../art/TreeArt';
import { SoilPatch } from '../../scene/SoilPatch';
import { DropIcon, PlusIcon } from '../../ui/icons';
import type { SlotPos } from './layout';
import css from './Park.module.css';

const Z = [7, 6, 5];

/** Дерево на участке. Позиция — центр основания ствола (pos.x, pos.y). */
export function TreeSlot({ tree, pos, justPlanted, onOpen }: { tree: TreeDto; pos: SlotPos; justPlanted: boolean; onOpen: () => void }) {
  const { artW } = pos;
  const artH = artW * 1.2;
  const top = artH * treeTopFraction(tree.species, tree.stage, tree.id);
  const soilW = artW * 0.86;
  return (
    <motion.button
      className={css.slot}
      style={{ left: pos.x - artW / 2, top: pos.y - artH, width: artW, height: artH + soilW * 0.14, zIndex: Z[pos.row] }}
      onClick={onOpen}
      whileTap={{ scale: 0.95 }}
      aria-label={tree.name}
    >
      <div className={css.soil} style={{ width: soilW, left: (artW - soilW) / 2, top: artH - soilW * 0.16 }}><SoilPatch /></div>
      <motion.div
        className={css.art}
        initial={justPlanted ? { scale: 0, y: 20 } : false}
        animate={{ scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 260, damping: 14, delay: 0.1 }}
      >
        <TreeArt species={tree.species} stage={tree.stage} water={tree.water} swayPhase={tree.slotIndex} seed={tree.id} />
      </motion.div>
      {tree.thirsty && (
        <motion.div
          className={css.bubble}
          data-thirsty={tree.thirsty}
          style={{ bottom: top + 4, scale: pos.row === 2 ? 0.86 : 1 }}
          animate={tree.thirsty ? { y: [0, -5, 0] } : { y: [0, -3, 0] }}
          transition={{ duration: tree.thirsty ? 1 : 2.6, repeat: Infinity, ease: 'easeInOut', delay: tree.slotIndex * 0.3 }}
        >
          <DropIcon size={16} level={tree.water / 100} />
          Пить!
        </motion.div>
      )}
    </motion.button>
  );
}

export function EmptySlot({ pos, onPlant }: { pos: SlotPos; onPlant: () => void }) {
  const { artW } = pos;
  const soilW = artW * 0.86;
  const btn = Math.round(Math.max(40, artW * 0.3));
  return (
    <motion.button
      className={css.slot}
      style={{ left: pos.x - artW / 2, top: pos.y - btn - 26, width: artW, height: btn + 26 + soilW * 0.14, zIndex: Z[pos.row] }}
      onClick={onPlant}
      whileTap={{ scale: 0.94 }}
      aria-label="Посадить дерево"
    >
      <div className={css.soil} style={{ width: soilW, left: (artW - soilW) / 2, top: btn + 26 - soilW * 0.16 }}><SoilPatch empty /></div>
      <motion.div className={css.plus} style={{ width: btn, height: btn, left: (artW - btn) / 2 }}
        animate={{ y: [0, -5, 0] }}
        transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut', delay: pos.row * 0.3 + (pos.x > 200 ? 0.5 : 0) }}>
        <PlusIcon size={btn * 0.5} />
      </motion.div>
    </motion.button>
  );
}

/** Табличка под участком: имя и вода. Рисуется в верхнем слое, чтобы её не закрывали кроны. */
export function SlotTag({ tree, pos, onClick }: { tree: TreeDto | null; pos: SlotPos; onClick: () => void }) {
  const w = Math.min(pos.artW * 0.92, 150);
  return (
    <button className={css.tag} data-empty={!tree} data-thirsty={tree?.thirsty ?? false} onClick={onClick}
      style={{ left: pos.x - w / 2, top: pos.y + 6, width: w }}>
      {tree ? (
        <>
          <b>{tree.name}</b>
          <span className={css.tagWater}><i style={{ width: `${tree.water}%` }} /></span>
        </>
      ) : (
        <b>Посадить</b>
      )}
    </button>
  );
}
