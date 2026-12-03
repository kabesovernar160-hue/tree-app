interface Props {
  stage: number;
  health: number;
}

/** Смешивает зелёный (здоровье 100) с жёлто-бурым (здоровье 0) */
function leafColor(health: number): string {
  const t = Math.min(1, Math.max(0, health / 100));
  const mix = (a: number, b: number) => Math.round(b + (a - b) * t);
  return `rgb(${mix(76, 176)}, ${mix(175, 140)}, ${mix(80, 60)})`;
}

const TRUNK = '#7a5230';

function Ground() {
  return (
    <>
      <ellipse cx="100" cy="182" rx="70" ry="10" fill="#8d6e63" />
      <ellipse cx="100" cy="180" rx="60" ry="7" fill="#a1887f" />
    </>
  );
}

function Seed() {
  return <ellipse cx="100" cy="176" rx="9" ry="6" fill="#8d5a2b" />;
}

function Sprout({ leaf }: { leaf: string }) {
  return (
    <g>
      <path d="M100 180 Q100 160 100 150" stroke="#558b2f" strokeWidth="3" fill="none" />
      <ellipse cx="91" cy="150" rx="10" ry="5" fill={leaf} transform="rotate(-25 91 150)" />
      <ellipse cx="109" cy="148" rx="10" ry="5" fill={leaf} transform="rotate(25 109 148)" />
    </g>
  );
}

function Sapling({ leaf }: { leaf: string }) {
  return (
    <g>
      <path d="M100 180 L100 120" stroke={TRUNK} strokeWidth="4" />
      <path d="M100 145 L85 132 M100 135 L114 124" stroke={TRUNK} strokeWidth="2.5" />
      <circle cx="84" cy="128" r="10" fill={leaf} />
      <circle cx="116" cy="120" r="11" fill={leaf} />
      <circle cx="100" cy="112" r="13" fill={leaf} />
    </g>
  );
}

function YoungTree({ leaf }: { leaf: string }) {
  return (
    <g>
      <path d="M95 180 L97 100 L103 100 L105 180 Z" fill={TRUNK} />
      <path d="M100 130 L78 110 M100 120 L124 102" stroke={TRUNK} strokeWidth="4" />
      <circle cx="100" cy="88" r="30" fill={leaf} />
      <circle cx="76" cy="104" r="20" fill={leaf} />
      <circle cx="126" cy="100" r="22" fill={leaf} />
    </g>
  );
}

function BigTree({ leaf }: { leaf: string }) {
  return (
    <g>
      <path d="M90 180 Q94 130 96 90 L104 90 Q106 130 110 180 Z" fill={TRUNK} />
      <path d="M98 130 L68 100 M102 115 L135 88 M100 100 L100 60" stroke={TRUNK} strokeWidth="5" />
      <circle cx="100" cy="60" r="38" fill={leaf} />
      <circle cx="62" cy="88" r="28" fill={leaf} />
      <circle cx="140" cy="84" r="30" fill={leaf} />
      <circle cx="80" cy="52" r="24" fill={leaf} />
      <circle cx="124" cy="48" r="24" fill={leaf} />
      <circle cx="100" cy="98" r="26" fill={leaf} />
    </g>
  );
}

export function Tree({ stage, health }: Props) {
  const leaf = leafColor(health);
  // Вянущее дерево слегка «никнет»
  const droop = health < 50 ? (50 - health) / 50 : 0;
  const parts = [<Seed key="0" />, <Sprout key="1" leaf={leaf} />, <Sapling key="2" leaf={leaf} />,
    <YoungTree key="3" leaf={leaf} />, <BigTree key="4" leaf={leaf} />];

  return (
    <svg className="tree" viewBox="0 0 200 200" role="img" aria-label="Дерево">
      <Ground />
      <g
        style={{ transform: `rotate(${droop * 8}deg) scaleY(${1 - droop * 0.08})`, transformOrigin: '100px 180px', transition: 'all .6s' }}
      >
        {parts[Math.min(stage, parts.length - 1)]}
      </g>
    </svg>
  );
}
