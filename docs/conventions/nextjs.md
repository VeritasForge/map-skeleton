# Next.js App Router Conventions

본 프로젝트의 Next.js 15 App Router 사용 규칙. Vercel 공식 가이드(`vercel-react-best-practices`, `vercel-composition-patterns`)를 강제.

## 1. 폴더 구조

```
src/
├── app/
│   ├── layout.tsx                 # Root layout
│   ├── page.tsx                   # 메인 지도 페이지
│   ├── error.tsx                  # Global error boundary
│   ├── not-found.tsx
│   ├── loading.tsx
│   ├── globals.css
│   ├── (map)/                     # 라우트 그룹 (URL 영향 없음)
│   │   ├── search/
│   │   │   ├── page.tsx
│   │   │   ├── _components/      # private folder (콜로케이션)
│   │   │   │   └── search-result-list.tsx
│   │   │   └── _actions/
│   │   │       └── search-places.ts  # 'use server'
│   │   └── places/[placeId]/page.tsx
│   └── api/
│       └── places/search/route.ts # Route Handler (Kakao 프록시)
├── components/                    # 3개 이상 라우트 공유 시
│   ├── ui/
│   └── map/
│       └── kakao-map-client.tsx  # 'use client'
├── lib/
│   ├── kakao/                    # SDK 래퍼
│   ├── utils/
│   └── env.ts                    # zod env validation
├── hooks/                        # 전역 client hooks
└── types/
```

**원칙**:
- 같은 모듈을 3개 이상 라우트에서 import할 때 `_components/` → `src/components/`로 승격 (3회 룰)
- 앱 디렉토리 안에서는 colocation (`_components/`, `_lib/`)
- 외부에서는 카테고리 기반 (`components/`, `lib/`, `hooks/`)

## 2. Server Component vs Client Component 결정 트리

**기본은 Server Component**. 다음 중 하나면 `'use client'`:
1. 이벤트 핸들러 (`onClick`, `onSubmit`)
2. `useState`, `useEffect`, `useReducer`
3. Browser-only API (`window`, `localStorage`, 지도 SDK)
4. React Context

`'use client'`는 **leaf 컴포넌트에 가깝게**. page/layout 최상위 금지.

```tsx
// ✅ 권장
// app/(map)/page.tsx (Server)
export default async function MapPage() {
  const places = await searchPlacesByKeyword('카페');  // server-side fetch
  return <SearchPanel places={places} />;  // server
}

// app/(map)/_components/search-panel.tsx (Server)
export function SearchPanel({ places }) {
  return (
    <div>
      <SearchInput />  {/* 'use client' */}
      <PlaceList places={places} />  {/* server */}
    </div>
  );
}
```

## 3. 데이터 페칭

### Server Component에서 직접 fetch
```ts
// src/lib/kakao/server.ts
import { cache } from 'react';
import 'server-only';

export const fetchPlace = cache(async (id: string) => {
  const res = await fetch(`https://dapi.kakao.com/...`, {
    headers: { Authorization: `KakaoAK ${process.env.KAKAO_REST_API_KEY}` },
    next: { revalidate: 60 },
  });
  if (!res.ok) throw new Error('KAKAO_API_ERROR');
  return res.json();
});
```

- `React.cache()`: per-request dedup (같은 요청에서 중복 호출 제거)
- `fetch(..., { next: { revalidate: 60 } })`: cross-request 캐시 (Next.js 15+ `'use cache'`도 가능)
- **`useEffect` 안에서 fetch 금지** (서버에서 미리 가져올 수 있는 경우)

### Server Action 패턴
```ts
'use server';

import { z } from 'zod';
import type { ActionResult } from '@/types/api';

const Input = z.object({ keyword: z.string().min(1).max(50) });

export async function searchPlaces(fd: FormData): Promise<ActionResult<Place[]>> {
  const parsed = Input.safeParse({ keyword: fd.get('keyword') });
  if (!parsed.success) return { ok: false, error: 'INVALID_KEYWORD' };

  try {
    const data = await searchPlacesByKeyword(parsed.data.keyword);
    return { ok: true, data };
  } catch (err) {
    console.error('searchPlaces', err);
    return { ok: false, error: 'KAKAO_API_ERROR' };
  }
}
```

- 반환은 항상 **discriminated union** (`{ ok, data } | { ok, error }`)
- `throw new Error('msg')` 금지 (client 직렬화 시 메시지 노출 위험)
- Server Action은 별도 POST 엔드포인트이므로 **page-level redirect로 가려지지 않음** → 인증 작업 시 첫 줄에서 `auth()` 재검증 (skeleton 단계에서는 해당 없음)

## 4. Route Handlers

```ts
// src/app/api/places/search/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { searchPlacesByKeyword } from '@/infrastructure/container';

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get('q');
  if (!q?.trim()) {
    return NextResponse.json({ error: 'query required' }, { status: 400 });
  }
  try {
    const places = await searchPlacesByKeyword(q);
    return NextResponse.json(
      { places },
      { headers: { 'Cache-Control': 's-maxage=60, stale-while-revalidate=300' } },
    );
  } catch (err) {
    return NextResponse.json({ error: 'KAKAO_API_ERROR' }, { status: 502 });
  }
}
```

- HTTP 메서드별 named export (`GET`, `POST`, `PUT`, `DELETE`)
- 본 프로젝트에서는 **카카오 API 프록시**, **외부 webhook** 진입점으로만 사용
- 일반 변경 작업은 Server Action 선호

## 5. `'use client'` 배치 규칙

```tsx
// ❌ 금지 — page 최상위
'use client';
export default function Page() { ... }

// ✅ 권장 — 인터랙티브 leaf만
// app/(map)/page.tsx (Server)
export default async function Page() {
  const places = await searchPlacesByKeyword('카페');
  return <MapView places={places} />;  // <MapView>는 'use client'
}

// app/(map)/_components/map-view.tsx
'use client';
export function MapView({ places }) {
  const [selected, setSelected] = useState(null);
  return <KakaoMapClient places={places} selectedId={selected} onSelect={setSelected} />;
}
```

## 6. 카카오 맵 통합

- SDK 로드: `<Script src="...&autoload=false" strategy="beforeInteractive" />` (root layout)
- 컴포넌트: `react-kakao-maps-sdk` v1.2.0의 `useKakaoLoader` + `<Map>`, `<MapMarker>`, `<MarkerClusterer>`
- 다크 모드: 지도 컨테이너에 `filter: invert(1) hue-rotate(180deg)` + 마커 img/InfoWindow는 역필터
- 장소 검색: **반드시** `app/api/places/search/route.ts`를 통해 서버에서 호출 (REST 키 서버 전용)
- 클라이언트에서 `kakao.maps.services.Places().keywordSearch()` 직접 호출 금지

## 7. 환경 변수

```ts
// src/lib/env.ts
import 'server-only';
import { z } from 'zod';

const ServerEnv = z.object({
  KAKAO_REST_API_KEY: z.string().min(1),
  DATABASE_URL: z.string().url(),
});

export const serverEnv = ServerEnv.parse(process.env);

// client용은 별도 (NEXT_PUBLIC_ prefix만)
export const PUBLIC_KAKAO_JS_KEY = process.env.NEXT_PUBLIC_KAKAO_MAP_JS_KEY ?? '';
```

- `KAKAO_REST_API_KEY`: **절대** `NEXT_PUBLIC_` prefix 금지
- `NEXT_PUBLIC_KAKAO_MAP_JS_KEY`: 클라이언트 노출 OK (카카오 콘솔 도메인 화이트리스트로 보호)
- `lib/env.ts`에 `import 'server-only'` 강제

## 8. 안티패턴

| 안티패턴 | 대체 |
|----------|------|
| `'use client'`를 page 최상위 | leaf 컴포넌트로 이동 |
| `useEffect(() => fetch(...), [])` | Server Component + Suspense |
| Server Action에서 `throw new Error` | discriminated union 반환 |
| Server Component에서 `fetch('dapi.kakao.com')` 직접 호출 | `container.ts` 경유 use case 호출 |
| 클라이언트에서 `KAKAO_REST_API_KEY` 사용 | Route Handler에서만 |
| `getServerSideProps` 사용 (Pages Router) | App Router로 통일 |
| `process.env.X`를 client component에 전달 | 빌드 시 NEXT_PUBLIC_ 미적용 변수 누출 위험 |
| 큰 객체를 client component props로 전달 | 필요한 필드만 추출 (RSC → Client 직렬화 비용) |

## 9. Vercel 가이드 강제

다음 스킬을 호출해 가이드 준수 자동화:
- `vercel-react-best-practices`: `bundle-barrel-imports`, `server-cache-react`, `server-serialization`, `server-no-shared-module-state`
- `vercel-composition-patterns`: 컴포넌트 합성 패턴
- `compound-engineering:ce-frontend-design`: 비주얼 디자인 품질
- `web-design-guidelines`: 접근성 / 웹 표준
