import { isMercosurPlate } from '../utils/format';

interface PlateBadgeProps {
  patente: string;
  size?: 'sm' | 'md' | 'lg';
}

export function PlateBadge({ patente, size = 'md' }: PlateBadgeProps) {
  const mercosur = isMercosurPlate(patente);

  const sizeClasses = {
    sm: 'min-w-[92px] text-xs',
    md: 'min-w-[116px] text-sm',
    lg: 'min-w-[146px] text-base',
  }[size];

  if (mercosur) {
    return (
      <div
        className={`keep-light inline-flex flex-col overflow-hidden rounded-md border border-slate-300 bg-white shadow-xs select-all shrink-0 ${sizeClasses}`}
        title={`Patente Mercosur: ${patente}`}
      >
        <div className="flex items-center justify-between bg-[#003399] px-1.5 py-[2px] text-[8px] font-bold tracking-widest text-white leading-none">
          <span>MERCOSUR</span>
          <span>AR</span>
        </div>
        <div className="font-plate px-2 py-1 text-center font-extrabold tracking-wider text-slate-900 leading-tight">
          {patente || 'SIN PATENTE'}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`inline-flex flex-col overflow-hidden rounded-md border-2 border-slate-700 bg-slate-900 shadow-xs select-all shrink-0 ${sizeClasses}`}
      title={`Patente: ${patente}`}
    >
      <div className="border-b border-slate-700 bg-slate-800 px-1.5 py-[2px] text-center text-[8px] font-semibold tracking-[0.2em] text-sky-300 leading-none">
        ARGENTINA
      </div>
      <div className="font-plate px-2 py-1 text-center font-extrabold tracking-wider text-white leading-tight">
        {patente || 'SIN PATENTE'}
      </div>
    </div>
  );
}
