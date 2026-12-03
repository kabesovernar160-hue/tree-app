export function HealthBar({ value, wilting }: { value: number; wilting: boolean }) {
  return (
    <div className="health">
      <div className="health-label">
        <span>💧 Вода</span>
        <span>{value}%{wilting ? ' — дерево вянет!' : ''}</span>
      </div>
      <div className="health-track">
        <div className={`health-fill ${wilting ? 'low' : ''}`} style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}
