# Hexagonal Architecture (Lightweight)

본 프로젝트의 핵심 아키텍처 패턴은 **Hexagonal (Ports & Adapters)** 입니다.
풀 DDD/Clean Architecture(4-5 레이어 + DI 컨테이너)는 의도적으로 채택하지 않습니다 — skeleton 단계에 boilerplate가 과도하기 때문.

## 1. 4 레이어 정의

```
┌──────────────────────────────────────────────────────────────┐
│  app/  (presentation — Next.js App Router)                   │
│  Server/Client Components, Server Actions, Route Handlers    │
└─────────────────────────┬────────────────────────────────────┘
                          │ calls use case
┌─────────────────────────▼────────────────────────────────────┐
│  application/                                                 │
│  Use Cases (함수) + Ports (interface). 'server-only'.        │
└────┬────────────────────────────────────────────────┬────────┘
     │ uses (DIP)                                     │ implements
     │                                                ▼
┌────▼─────────────────────┐         ┌───────────────────────────┐
│  domain/                 │         │  infrastructure/          │
│  Entity, VO, Domain Err. │         │  Drizzle / Kakao Adapter  │
│  순수, 외부 의존 0.       │         │  ports를 구현              │
└──────────────────────────┘         └───────────────────────────┘
                                              │
                                              ▼
                                  ┌────────────────────┐
                                  │  외부 시스템         │
                                  │  Kakao API / Postgres│
                                  └────────────────────┘
```

## 2. 레이어별 책임 & 제약

| 레이어 | 책임 | 의존 허용 | 의존 금지 |
|--------|------|----------|----------|
| `domain/` | Entity (id 동등성), Value Object (값 동등성), Domain Error, 도메인 불변조건 | 자기 자신만 | 외부 모듈 전부 (Next.js, Drizzle, Kakao 등) |
| `application/` | Use case 함수, Port interface 선언 | `domain` | `infrastructure`, `app`, 외부 SDK |
| `infrastructure/` | Port 구현. Drizzle, Kakao SDK, fetch 직접 호출 | `domain`, `application` (port만) | `app` |
| `app/` | RSC/Server Action/Route Handler. 데이터 페치 + 렌더. | `application` (use case만, container 경유), `components`, `lib` | `infrastructure` 직접 import 금지 |

## 3. 의존성 방향 (Dependency Inversion Principle)

모든 화살표는 **안쪽(domain)** 을 향합니다. `infrastructure`가 `application/ports`를 **구현**하므로 의존성이 역전됩니다.

```
app  ──→  application/use-cases  ──→  domain
                  ↑
                  │ implements
infrastructure ───┘
```

## 4. Port / Adapter 패턴

### Port (interface, application 레이어)
```ts
// src/application/ports/place-search-port.ts
import 'server-only';
import type { Place } from '@/domain/place/place';

export interface PlaceSearchInput {
  readonly query: string;
  readonly center?: { readonly x: string; readonly y: string };
  readonly page?: number;
  readonly size?: number;
}

export interface PlaceSearchPort {
  search(input: PlaceSearchInput): Promise<readonly Place[]>;
}
```

### Adapter (구현, infrastructure 레이어)
```ts
// src/infrastructure/kakao/kakao-place-search-adapter.ts
import 'server-only';
import type { PlaceSearchPort } from '@/application/ports/place-search-port';

export class KakaoPlaceSearchAdapter implements PlaceSearchPort {
  constructor(private readonly restKey: string) {}
  async search(input) { /* fetch dapi.kakao.com */ }
}
```

### Wiring (container)
```ts
// src/infrastructure/container.ts
import 'server-only';
import { KakaoPlaceSearchAdapter } from './kakao/kakao-place-search-adapter';
import { makeSearchPlacesByKeyword } from '@/application/use-cases/search-places-by-keyword';

const placeSearch = new KakaoPlaceSearchAdapter(process.env.KAKAO_REST_API_KEY!);
export const searchPlacesByKeyword = makeSearchPlacesByKeyword({ placeSearch });
```

### 사용처 (presentation)
```ts
// src/app/(map)/page.tsx (Server Component)
import { searchPlacesByKeyword } from '@/infrastructure/container';

export default async function MapPage({ searchParams }) {
  const { q } = await searchParams;
  const places = q ? await searchPlacesByKeyword(q) : [];
  // ...
}
```

## 5. Next.js 매핑

| Next.js 개념 | 호출 방향 | 책임 |
|--------------|-----------|------|
| **Server Component** (`page.tsx`, `layout.tsx`) | `presentation → application` | 데이터 fetch + 렌더 |
| **Server Action** (`'use server'`) | `presentation → application` | 변경 작업 (북마크 등) |
| **Route Handler** (`app/api/*/route.ts`) | `presentation → application` | 외부 API 진입점 (Kakao 프록시, webhook) |
| **Client Component** (`'use client'`) | `presentation only` | 인터랙션. props로만 데이터 받기 |
| **Middleware** / `proxy.ts` | 진입 가드 | 인증 등 (skeleton 단계 미사용) |

## 6. 금지 사항 (안티패턴)

- Server Component에서 `fetch('https://dapi.kakao.com/...')` 직접 호출 → use case 호출
- `app/` 에서 `import { db } from '@/infrastructure/db'` → `container.ts` 경유
- 도메인 Entity를 그대로 client에 넘기기 → **DTO로 평탄화**
- 도메인 layer에 `import 'server-only'` 또는 `process.env` 사용 → 도메인은 순수
- Aggregate Root + Domain Event 도입 → skeleton 단계 over-engineering

## 7. 본 프로젝트 도메인 적용

```
src/domain/place/
├── place.ts                    # Entity (id 동등성)
├── coordinates.ts              # VO (lat/lng 값 동등성, 범위 검증)
├── place-category.ts           # union type (MT1, FD6, ...)
└── errors.ts                   # PlaceNotFoundError, InvalidCoordinatesError

src/application/
├── ports/
│   ├── place-search-port.ts    # Kakao 추상화
│   └── place-repository-port.ts # DB 추상화
└── use-cases/
    └── search-places-by-keyword.ts

src/infrastructure/
├── kakao/
│   ├── kakao-place-search-adapter.ts  # implements PlaceSearchPort
│   └── kakao-types.ts
├── db/
│   ├── drizzle-place-repository.ts    # implements PlaceRepositoryPort
│   ├── schema/
│   └── client.ts
└── container.ts
```

## 8. 12살 비유

> 카카오 API는 **레고 블록 공장**(외부), 도메인은 **레고 설명서**(순수 규칙), Adapter는 **공장에서 받은 블록을 우리 상자에 옮겨 담는 사람**(번역기).
> 설명서는 공장이 카카오에서 네이버로 바뀌어도 그대로다. Adapter만 새로 만들면 된다. 그래서 "외부와 도메인 사이의 외피(hexagon)"라는 이름이 붙었다.
