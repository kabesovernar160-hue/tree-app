import { motion } from 'framer-motion';
import { Button } from '../ui/Button';

/** Магазин — заглушка этапа 2 (см. ROADMAP) */
export function ShopScreen() {
  return (
    <div style={{
      minHeight: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center',
      padding: 'calc(72px + var(--safe-top)) 28px calc(var(--tabbar-h) + 40px + var(--safe-bottom))',
    }}>
      <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 200, damping: 18 }}>
        <ShopArt />
      </motion.div>
      <h1 style={{ fontSize: 28, fontWeight: 900, marginTop: 10 }}>Скоро откроется</h1>
      <p style={{ color: 'var(--text-muted)', fontSize: 16, lineHeight: 1.4, margin: '8px 0 22px', maxWidth: 300 }}>
        Здесь появятся удобрения, горшки и украшения для твоего парка. Копи монеты!
      </p>
      <Button variant="soft" disabled>🔒 Магазин закрыт</Button>
    </div>
  );
}

function ShopArt() {
  return (
    <svg width="220" height="190" viewBox="0 0 220 190" aria-hidden>
      <ellipse cx="110" cy="178" rx="96" ry="10" fill="rgba(0,0,0,.08)" />
      <rect x="34" y="70" width="152" height="104" rx="12" fill="#F6E2C0" />
      <rect x="34" y="150" width="152" height="24" rx="8" fill="#D9B88B" />
      <rect x="86" y="104" width="48" height="70" rx="8" fill="#B07A52" />
      <circle cx="124" cy="140" r="3.5" fill="#FFC83D" />
      <rect x="46" y="96" width="30" height="30" rx="6" fill="#CDEEFC" />
      <rect x="144" y="96" width="30" height="30" rx="6" fill="#CDEEFC" />
      {/* полосатый навес */}
      {Array.from({ length: 8 }, (_, i) => (
        <path key={i} d={`M${24 + i * 21.5} 48 h21.5 v26 a10.75 10.75 0 0 1 -21.5 0 Z`} fill={i % 2 ? '#FFFFFF' : '#F06B5B'} />
      ))}
      <rect x="20" y="36" width="180" height="16" rx="8" fill="#D9564A" />
      {/* вывеска */}
      <motion.g animate={{ rotate: [-3, 3, -3] }} transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }} style={{ originX: '110px', originY: '10px' }}>
        <path d="M90 10 L80 30 M130 10 L140 30" stroke="#8A5A3A" strokeWidth="3" />
        <rect x="70" y="18" width="80" height="24" rx="8" fill="#4CB050" />
        <text x="110" y="35" textAnchor="middle" fontFamily="Nunito, sans-serif" fontWeight="900" fontSize="13" fill="#fff">СКОРО</text>
      </motion.g>
      {/* горшочки */}
      <path d="M54 150 h20 l-3 22 h-14 Z" fill="#E07B54" />
      <circle cx="64" cy="142" r="10" fill="#6DBB52" />
      <path d="M150 150 h20 l-3 22 h-14 Z" fill="#E07B54" />
      <circle cx="156" cy="143" r="7" fill="#F5A9C6" /><circle cx="165" cy="140" r="7" fill="#F5A9C6" />
    </svg>
  );
}
