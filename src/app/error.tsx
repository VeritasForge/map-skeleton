'use client';

import { useEffect } from 'react';

type ErrorPageProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function ErrorPage({ error, reset }: ErrorPageProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex h-screen items-center justify-center bg-zinc-950 text-zinc-100">
      <div className="text-center">
        <h2 className="text-xl font-semibold text-red-400">문제가 발생했습니다</h2>
        <button
          type="button"
          onClick={reset}
          className="mt-4 rounded bg-zinc-800 px-4 py-2 text-sm hover:bg-zinc-700"
        >
          다시 시도
        </button>
      </div>
    </main>
  );
}
