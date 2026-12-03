import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import {
  DEFAULT_CONFIG, isPremiumSpecies, MAX_STAGE, PREMIUM_SPECIES_LIST, REGULAR_SPECIES_LIST,
  type SpeciesId, type SpeciesInfo, type TreeDto,
} from '@tree/shared';
import { TreeArt } from '../../art/TreeArt';
import { errorText, useStore } from '../../store';
import { haptic } from '../../telegram';
import { Button } from '../../ui/Button';
import { CoinIcon, DiceIcon, GemIcon } from '../../ui/icons';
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
  const premium = isPremiumSpecies(species);
  // редкие виды: цена в кристаллах (заглушка) — сажать можно только в бете, и бесплатно
  const premiumOpen = park?.premiumAvailable ?? false;
  const locked = premium && !premiumOpen;
  const price = premium ? 0 : (prices?.[species] ?? 0);
  const affordable = coins >= price;
  const valid = len >= MIN && len <= MAX && affordable && !locked;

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
        {REGULAR_SPECIES_LIST.map((s) => {
          const p = prices?.[s.id as keyof typeof prices] ?? 0;
          return (
            <SpeciesCard key={s.id} info={s} on={s.id === species} onPick={() => setSpecies(s.id)}
              price={p === 0
                ? <div className={css.price} data-free="true">Бесплатно</div>
                : <div className={css.price} data-short={p > coins}><CoinIcon size={16} />{p}</div>} />
          );
        })}
      </div>

      <div className={css.premiumHead}>
        <GemIcon size={22} />
        <div>
          <b>Редкие деревья</b>
          <span>Красивее и приносят в {INCOME_RANGE} больше монет</span>
        </div>
      </div>
      <div className={css.grid}>
        {PREMIUM_SPECIES_LIST.map((s) => {
          const gems = park?.premiumSeedPrices?.[s.id as keyof NonNullable<typeof park>['premiumSeedPrices']];
          return (
            <SpeciesCard key={s.id} info={s} premium on={s.id === species} onPick={() => setSpecies(s.id)}
              price={premiumOpen
                ? <div className={css.price} data-free="true">Бета: бесплатно</div>
                : <div className={css.price} data-gem="true"><GemIcon size={16} />{gems ?? '—'} · Скоро</div>} />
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
      <div className={css.hint} data-error={Boolean(error) || len > MAX || !affordable} data-gem={locked && !error}>
        {error ?? (locked
          ? 'Редкие деревья скоро можно будет посадить за кристаллы 💎'
          : !affordable ? `Не хватает ${price - coins} монет — деревья приносят их сами, загляни позже`
          : len > MAX ? `Слишком длинно: не больше ${MAX} символов` : `${len}/${MAX}`)}
      </div>

      <Button size="l" block disabled={!valid || busy} onClick={submit}>
        {busy ? 'Сажаем…'
          : locked ? <><GemIcon size={22} /> Скоро — за кристаллы</>
          : price > 0 ? <>🌱 Посадить за {price} <CoinIcon size={22} /></>
          : '🌱 Посадить бесплатно'}
      </Button>
    </Sheet>
  );
}

/** Во сколько раз редкие виды доходнее: «2–3 раза» по config.speciesIncome */
const INCOME_RANGE = (() => {
  const m = PREMIUM_SPECIES_LIST.map((s) => DEFAULT_CONFIG.speciesIncome[s.id]);
  const lo = Math.min(...m);
  const hi = Math.max(...m);
  return lo === hi ? `${lo} раза` : `${lo}–${hi} раза`;
})();

function SpeciesCard({ info: s, on, premium = false, price, onPick }: {
  info: SpeciesInfo;
  on: boolean;
  premium?: boolean;
  price: React.ReactNode;
  onPick: () => void;
}) {
  const income = DEFAULT_CONFIG.speciesIncome[s.id];
  return (
    <motion.button className={css.card} data-on={on} data-premium={premium} whileTap={{ scale: 0.95 }}
      onClick={() => { haptic.select(); onPick(); }}>
      <div className={css.preview} data-species={s.id}>
        <div style={{ width: 86 }}>
          <TreeArt species={s.id} stage={MAX_STAGE} swayPhase={s.id.length} />
        </div>
      </div>
      {price}
      {income > 1 && <div className={css.income}>×{income} дохода</div>}
      <div className={css.cardTitle}>{s.emoji} {s.title}</div>
      <div className={css.cardDesc}>{s.description}</div>
      {on && (
        <motion.div className={css.check} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 20 }}>
          ✓
        </motion.div>
      )}
    </motion.button>
  );
}
