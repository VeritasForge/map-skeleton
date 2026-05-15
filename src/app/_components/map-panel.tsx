'use client';

import dynamic from 'next/dynamic';
import type { PlaceDto } from '@/domain/place/place';

const KakaoMapClient = dynamic(
  () => import('@/components/map/kakao-map-client').then((m) => m.KakaoMapClient),
  { ssr: false, loading: () => <div className="h-full w-full bg-zinc-900" /> },
);

type MapPanelProps = {
  readonly places: readonly PlaceDto[];
  readonly selectedId: string | null;
  readonly onSelect: (id: string) => void;
};

export function MapPanel(props: MapPanelProps) {
  return (
    <div className="relative h-full w-full bg-zinc-900">
      <KakaoMapClient {...props} />
    </div>
  );
}
