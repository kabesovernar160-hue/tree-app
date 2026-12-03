import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { DEFAULT_CONFIG, MAX_STAGE, SPECIES_LIST, type SpeciesId, type TreeDto } from '@tree/shared';
import { TreeArt } from '../../art/TreeArt';
import { errorText, useStore } from '../../store';
import { haptic } from '../../telegram';
import { Button } from '../../ui/Button';
import { CoinIcon, DiceIcon } from '../../ui/icons';
import { Sheet } from '../../ui/Sheet';
import css from './PlantSheet.module.css';

const NAMES = ['Айя', 'Луна', 'Кеша', 'Буся', 'Тимоша', 'Ветерок', 'Солнышко', 'Маруся', 'Гоша', 'Пушок', 'Рябинка', 'Лиса', 'Бублик', 'Звёздочка', 'Кнопка', 'Шишкин'];
const { nameMinLength: MIN, nameMaxLength: MAX } = DEFAULT_CONFIG;

interface Props {
  slotIndex: number | null;
  onClose: () => void;
  onPlanted: (tree: TreeDto) => void;
}

export function PlantSheet({ slotIndex, onClose, onPlanted }: Props) {
  const { plant, park, me } = useStore();
  const prices = park?.seedPrices;
  const coins = me?.coins ?? 0;
  const [species, setSpecies] = useState<SpeciesId>('oak');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (slotIndex !== null) { setName(''); setError(null); }
  }, [slotIndex]);

  const len = [...name.trim()].length;
  const price = prices?.[species] ?? 0;
  const affordable = coins >= price;
  const valid = len >= MIN && len <= MAX && affordable;

  const submit = async () => {
    if (slotIndex === null || !valid || busy) return;
    setBusy(true);
    setError(null);
    try {
      const tree = await plant({ species, name: name.trim(), slotIndex });
      haptic.success();
      onPlanted(tree);
    } catch (e) {
      haptic.error();
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet open={slotIndex !== null} onClose={onClose} title="Посадить дерево">
      <div className={css.grid}>
        {SPECIES_LIST.map((s) => {
          const on = s.id === species;
          return (
            <motion.button key={s.id} className={css.card} data-on={on} whileTap={{ scale: 0.95 }}
              onClick={() => { haptic.select(); setSpecies(s.id); }}>
              <div className={css.preview} data-species={s.id}>
                <div style={{ width: 92 }}>
                  <TreeArt species={s.id} stage={MAX_STAGE} swayPhase={s.id.length} />
                </div>
              </div>
              <div className={css.price} data-free={(prices?.[s.id] ?? 0) === 0} data-short={(prices?.[s.id] ?? 0) > coins}>
                {(prices?.[s.id] ?? 0) === 0 ? 'Бесплатно' : <><CoinIcon size={16} />{prices?.[s.id]}</>}
              </div>
              <div className={css.cardTitle}>{s.emoji} {s.title}</div>
              <div className={css.cardDesc}>{s.description}</div>
              {on && (
                <motion.div className={css.check} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 20 }}>
                  ✓
                </motion.div>
              )}
            </motion.button>
          );
        })}
      </div>

      <label className={css.label} htmlFor="tree-name">Как назовём?</label>
      <div className={css.inputRow}>
        <input id="tree-name" className={css.input} value={name} maxLength={MAX + 4} placeholder="Например, Айя"
          autoComplete="off" enterKeyHint="done"
          onChange={(e) => { setName(e.target.value); setError(null); }}
          onKeyDown={(e) => e.key === 'Enter' && submit()} />
        <motion.button className={css.dice} whileTap={{ rotate: 180, scale: 0.9 }} aria-label="Случайное имя"
          onClick={() => { haptic.select(); setName(NAMES[Math.floor(Math.random() * NAMES.length)]); setError(null); }}>
          <DiceIcon size={26} />
        </motion.button>
      </div>
      <div className={css.hint} data-error={Boolean(error) || len > MAX || !affordable}>
        {error ?? (!affordable ? `Не хватает ${price - coins} монет — деревья приносят их сами, загляни позже` : len > MAX ? `Слишком длинно: не больше ${MAX} символов` : `${len}/${MAX}`)}
      </div>

      <Button size="l" block disabled={!valid || busy} onClick={submit}>
        {busy ? 'Сажаем…' : price > 0 ? <>🌱 Посадить за {price} <CoinIcon size={22} /></> : '🌱 Посадить бесплатно'}
      </Button>
    </Sheet>
  );
}
