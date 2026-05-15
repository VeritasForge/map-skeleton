'use client';

import { useEffect, useMemo } from 'react';
import { Map as KakaoMap, MapMarker, useKakaoLoader } from 'react-kakao-maps-sdk';
import type { PlaceDto } from '@/domain/place/place';

type KakaoMapClientProps = {
  readonly places: readonly PlaceDto[];
  readonly selectedId: string | null;
  readonly onSelect: (id: string) => void;
};

const SEOUL_CITY_HALL = { lat: 37.5665, lng: 126.978 } as const;

export function KakaoMapClient({ places, selectedId, onSelect }: KakaoMapClientProps) {
  const appkey = process.env.NEXT_PUBLIC_KAKAO_MAP_JS_KEY ?? '';
  const [loading, error] = useKakaoLoader({
    appkey,
    libraries: ['services', 'clusterer'],
  });

  const center = useMemo(() => {
    const selected = selectedId !== null ? places.find((p) => p.id === selectedId) : undefined;
    if (selected) return { lat: selected.lat, lng: selected.lng };
    if (places.length > 0) {
      const head = places[0];
      if (head) return { lat: head.lat, lng: head.lng };
    }
    return SEOUL_CITY_HALL;
  }, [places, selectedId]);

  useEffect(() => {
    if (error) console.error('Kakao SDK load error', error);
  }, [error]);

  if (loading) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-zinc-900 text-zinc-400">
        지도를 불러오는 중…
      </div>
    );
  }
  if (error) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-zinc-900 text-red-400">
        지도 로드에 실패했습니다
      </div>
    );
  }

  return (
    <div className="kakao-map-dark h-full w-full">
      <KakaoMap
        center={center}
        level={5}
        style={{ width: '100%', height: '100%' }}
        aria-label="카카오 지도"
      >
        {places.map((p) => (
          <MapMarker
            key={p.id}
            position={{ lat: p.lat, lng: p.lng }}
            title={p.name}
            onClick={() => onSelect(p.id)}
            clickable
          />
        ))}
      </KakaoMap>
    </div>
  );
}
