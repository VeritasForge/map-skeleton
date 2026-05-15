'use client';

import { useState } from 'react';

type TopBarProps = {
  readonly initialKeyword?: string;
  readonly onSubmit: (keyword: string) => void;
  readonly loading: boolean;
};

export function TopBar({ initialKeyword = '', onSubmit, loading }: TopBarProps) {
  const [value, setValue] = useState(initialKeyword);

  return (
    <header className="flex h-14 items-center gap-3 border-b border-zinc-800 bg-zinc-950 px-4">
      <div className="flex items-center gap-2 pr-2">
        <span
          className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-yellow-400 font-bold text-zinc-900"
          aria-hidden="true"
        >
          k
        </span>
        <span className="text-sm font-semibold tracking-tight text-zinc-100">kakao map</span>
      </div>

      <search className="flex flex-1 items-center">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const trimmed = value.trim();
            if (trimmed.length === 0) return;
            onSubmit(trimmed);
          }}
          className="flex flex-1 items-center gap-2"
        >
          <label htmlFor="keyword" className="sr-only">
            장소, 주소, 버스 검색
          </label>
          <input
            id="keyword"
            type="search"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="장소, 주소, 버스 검색"
            maxLength={50}
            className="flex-1 rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-yellow-400 focus:outline-none focus:ring-1 focus:ring-yellow-400"
            autoComplete="off"
          />
          <button
            type="submit"
            disabled={loading || value.trim().length === 0}
            className="rounded-md bg-yellow-400 px-4 py-2 text-sm font-medium text-zinc-900 transition hover:bg-yellow-300 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-500"
          >
            {loading ? '검색중…' : '검색'}
          </button>
        </form>
      </search>
    </header>
  );
}
