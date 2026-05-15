'use client';

import type { PlaceDto } from '@/domain/place/place';

type ResultListPanelProps = {
  readonly places: readonly PlaceDto[];
  readonly selectedId: string | null;
  readonly onSelect: (id: string) => void;
  readonly loading: boolean;
  readonly error: string | null;
  readonly keyword: string | null;
};

function formatDistance(meters?: number): string | null {
  if (meters === undefined) return null;
  if (meters >= 1000) return `${(meters / 1000).toFixed(1)}km`;
  return `${meters}m`;
}

export function ResultListPanel({
  places,
  selectedId,
  onSelect,
  loading,
  error,
  keyword,
}: ResultListPanelProps) {
  if (loading) {
    return (
      <aside className="flex w-96 flex-col border-r border-zinc-800 bg-zinc-900">
        <Header keyword={keyword} count={null} />
        <div className="flex flex-1 items-center justify-center text-sm text-zinc-400">
          검색 중…
        </div>
      </aside>
    );
  }

  if (error) {
    return (
      <aside className="flex w-96 flex-col border-r border-zinc-800 bg-zinc-900">
        <Header keyword={keyword} count={null} />
        <div className="flex flex-1 items-center justify-center px-4 text-center text-sm text-red-400">
          {error}
        </div>
      </aside>
    );
  }

  if (keyword === null) {
    return (
      <aside className="flex w-96 flex-col border-r border-zinc-800 bg-zinc-900">
        <Header keyword={null} count={null} />
        <div className="flex flex-1 items-center justify-center px-6 text-center text-sm text-zinc-500">
          상단 검색창에 장소를 입력해 보세요.
          <br />
          예) 강남역 카페
        </div>
      </aside>
    );
  }

  if (places.length === 0) {
    return (
      <aside className="flex w-96 flex-col border-r border-zinc-800 bg-zinc-900">
        <Header keyword={keyword} count={0} />
        <div className="flex flex-1 items-center justify-center text-sm text-zinc-500">
          검색 결과가 없습니다.
        </div>
      </aside>
    );
  }

  return (
    <aside className="flex w-96 flex-col border-r border-zinc-800 bg-zinc-900">
      <Header keyword={keyword} count={places.length} />
      <ul className="flex-1 divide-y divide-zinc-800 overflow-y-auto">
        {places.map((p) => {
          const isSelected = p.id === selectedId;
          const distance = formatDistance(p.distanceMeters);
          return (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => onSelect(p.id)}
                className={`block w-full px-4 py-3 text-left transition ${
                  isSelected
                    ? 'bg-zinc-800 ring-1 ring-inset ring-yellow-400'
                    : 'hover:bg-zinc-800/60'
                }`}
                aria-current={isSelected}
              >
                <div className="flex items-baseline gap-2">
                  <h3 className="truncate text-sm font-semibold text-zinc-100">{p.name}</h3>
                  {p.category !== undefined && (
                    <span className="shrink-0 rounded-sm bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-400">
                      {p.category}
                    </span>
                  )}
                </div>
                <p className="mt-1 truncate text-xs text-zinc-400">{p.address}</p>
                <div className="mt-1 flex items-center gap-3 text-xs text-zinc-500">
                  {p.phone !== undefined && <span>{p.phone}</span>}
                  {distance !== null && <span>{distance}</span>}
                  {p.placeUrl !== undefined && (
                    <a
                      href={p.placeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="text-yellow-400 hover:underline"
                    >
                      상세
                    </a>
                  )}
                </div>
              </button>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}

function Header({ keyword, count }: { keyword: string | null; count: number | null }) {
  return (
    <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3">
      <h2 className="text-sm font-semibold text-zinc-100">
        {keyword === null ? '장소 검색' : `"${keyword}"`}
      </h2>
      {count !== null && <span className="text-xs text-zinc-500">{count}건</span>}
    </div>
  );
}
