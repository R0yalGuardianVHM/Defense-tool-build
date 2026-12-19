import { useState } from 'react';
import { Shield, Crosshair, Swords, Compass } from 'lucide-react';
import { TROOP_META } from '../data/metaTargets';
import { TroopType } from '../types/defense';

interface TroopEmblemProps {
  type: TroopType;
  size?: 'sm' | 'md' | 'lg';
}

export function TroopEmblem({ type, size = 'md' }: TroopEmblemProps) {
  const [failed, setFailed] = useState(false);
  const meta = TROOP_META[type];
  const dim =
    size === 'sm' ? 'w-7 h-7 rounded-md' : size === 'lg' ? 'w-11 h-11 rounded-lg' : 'w-9 h-9 rounded-md';

  const FallbackIcon =
    type === 'ground' ? Shield : type === 'ranged' ? Crosshair : type === 'mounted' ? Swords : Compass;

  if (failed) {
    return (
      <div
        className={`${dim} shrink-0 flex items-center justify-center bg-[#1b2029] border border-[#252b36]`}
        style={{ color: meta.color }}
      >
        <FallbackIcon className="w-4 h-4" />
      </div>
    );
  }

  return (
    <img
      src={meta.emblem}
      alt={`${meta.label} emblem`}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${dim} shrink-0 object-cover border border-[#252b36] bg-[#14181f]`}
    />
  );
}
