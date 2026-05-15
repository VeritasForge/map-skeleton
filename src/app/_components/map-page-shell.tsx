'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { PlaceDto } from '@/domain/place/place';
import type { PlacesSearchResponse } from '@/types/api';
import { MapPanel } from './map-panel';
import { ResultListPanel } from './result-list-panel';
import { TopBar } from './top-bar';

type SearchState = {
  readonly keyword: string | null;
  readonly places: readonly PlaceDto[];
  readonly loading: boolean;
  readonly error: string | null;
};

const INITIAL_STATE: SearchState = {
  keyword: null,
  places: [],
  loading: false,
  error: null,
};

export function MapPageShell() {
  const [state, setState] = useState<SearchState>(INITIAL_STATE);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Unmount 시 in-flight 요청 취소
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const handleSearch = useCallback(async (keyword: string) => {
    // 이전 요청 취소 (race condition 방지)
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setState({ keyword, places: [], loading: true, error: null });
    setSelectedId(null);

    try {
      const url = `/api/places/search?q=${encodeURIComponent(keyword)}`;
      const res = await fetch(url, { method: 'GET', signal: controller.signal });
      // 응답 도착 시점에 자신이 아직 최신 요청인지 확인 (keyword guard)
      if (abortRef.current !== controller) return;

      if (!res.ok) {
        const message =
          res.status === 429
            ? '검색 요청이 너무 많습니다. 잠시 후 다시 시도해주세요.'
            : res.status === 400
              ? '검색어를 다시 확인해주세요.'
              : res.status === 504
                ? '검색 응답이 지연됩니다. 잠시 후 다시 시도해주세요.'
                : '검색 서버에 문제가 있습니다.';
        setState({ keyword, places: [], loading: false, error: message });
        return;
      }
      const data = (await res.json()) as PlacesSearchResponse;
      if (abortRef.current !== controller) return;
      setState({ keyword, places: data.items, loading: false, error: null });
      if (data.items.length > 0) {
        const head = data.items[0];
        if (head) setSelectedId(head.id);
      }
    } catch (err) {
      // AbortError는 의도된 취소 — UI 변경 없음
      if (err instanceof DOMException && err.name === 'AbortError') return;
      console.error('search failed', err);
      setState({
        keyword,
        places: [],
        loading: false,
        error: '네트워크 오류가 발생했습니다.',
      });
    }
  }, []);

  return (
    <div className="flex h-screen flex-col bg-zinc-950 text-zinc-100">
      <TopBar onSubmit={handleSearch} loading={state.loading} />
      <div className="flex flex-1 overflow-hidden">
        <ResultListPanel
          places={state.places}
          selectedId={selectedId}
          onSelect={setSelectedId}
          loading={state.loading}
          error={state.error}
          keyword={state.keyword}
        />
        <main className="relative flex-1">
          <MapPanel places={state.places} selectedId={selectedId} onSelect={setSelectedId} />
        </main>
      </div>
    </div>
  );
}
