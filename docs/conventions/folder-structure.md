# Folder Structure & File Naming

## 1. 루트 구조

```
map/
├── AGENTS.md                       # SSOT (모든 에이전트 룰)
├── CLAUDE.md → AGENTS.md           # 심링크
├── .github/copilot-instructions.md → ../AGENTS.md  # 심링크
├── README.md                       # 사람용
├── docs/                           # 상세 룰
│   ├── architecture/
│   │   └── hexagonal.md
│   ├── conventions/
│   │   ├── typescript.md
│   │   ├── nextjs.md
│   │   ├── testing.md
│   │   └── folder-structure.md
│   ├── domain/
│   │   └── glossary.md
│   └── adr/
│       ├── 0001-architecture.md
│       ├── 0002-orm.md
│       └── ...
├── docker-compose.yml              # PostgreSQL 16 (port 5434)
├── .env.local                      # gitignore (Kakao keys, DATABASE_URL)
├── .env.example                    # 커밋 가능한 예시
├── .gitignore
├── .editorconfig
├── .nvmrc
├── package.json
├── tsconfig.json
├── biome.json
├── next.config.ts
├── drizzle.config.ts
├── playwright.config.ts
├── vitest.config.ts
└── src/
    ├── domain/             # 순수 TS. 외부 의존성 0.
    ├── application/        # Use Case + Port. 'server-only'.
    ├── infrastructure/     # Adapter 구현.
    ├── app/                # Next.js App Router.
    ├── components/         # 3 라우트 이상 공유 UI.
    ├── lib/                # 순수 함수, SDK 래퍼.
    ├── hooks/              # 전역 client hooks.
    ├── types/              # 전역 타입.
    └── styles/
```

## 2. src/ 상세

### `src/domain/`
```
domain/
└── place/
    ├── place.ts                    # Entity
    ├── coordinates.ts              # VO (lat/lng 범위 검증)
    ├── place-category.ts           # union type
    └── errors.ts                   # PlaceNotFoundError 등
```

### `src/application/`
```
application/
├── ports/                          # interface 정의
│   ├── place-search-port.ts
│   └── place-repository-port.ts
└── use-cases/                      # 함수 형태 use case
    └── search-places-by-keyword.ts
```

### `src/infrastructure/`
```
infrastructure/
├── kakao/
│   ├── kakao-place-search-adapter.ts
│   ├── kakao-http-client.ts
│   └── kakao-types.ts
├── db/
│   ├── client.ts                   # Drizzle 인스턴스
│   ├── schema/
│   │   ├── index.ts                # 스키마 모음 (barrel 예외)
│   │   └── places.ts
│   └── drizzle-place-repository.ts
└── container.ts                    # wiring (factory)
```

### `src/app/` (Next.js)
```
app/
├── layout.tsx                      # Root + SDK Script
├── page.tsx                        # 메인 지도 페이지
├── error.tsx
├── not-found.tsx
├── loading.tsx
├── globals.css
├── (map)/                          # 라우트 그룹
│   ├── _components/                # 콜로케이션
│   │   ├── top-bar.tsx
│   │   ├── result-list-panel.tsx
│   │   ├── map-panel.tsx
│   │   └── floating-controls.tsx
│   └── _actions/
│       └── search-places.ts
└── api/
    └── places/
        └── search/
            └── route.ts
```

### `src/components/` (3 라우트 이상 공유)
```
components/
├── ui/                             # 디자인 시스템 원자
│   ├── button.tsx
│   ├── input.tsx
│   └── ...
└── map/                            # 지도 도메인 공유
    └── kakao-map-client.tsx        # 'use client'
```

### `src/lib/`
```
lib/
├── kakao/
│   ├── client.ts                   # 클라이언트 SDK 헬퍼
│   └── server.ts                   # REST 호출 (server-only)
├── utils/
│   ├── geo.ts                      # 거리 계산 등 순수 함수
│   └── format.ts
└── env.ts                          # zod env validation (server-only)
```

## 3. 파일 네이밍 매트릭스

| 종류 | 파일 케이스 | export 케이스 | 예시 파일 | 예시 export |
|------|------------|--------------|----------|-------------|
| Server Component | kebab-case.tsx | PascalCase | `place-detail.tsx` | `export function PlaceDetail()` |
| Client Component | kebab-case.tsx | PascalCase | `kakao-map-client.tsx` | `export function KakaoMapClient()` |
| Custom Hook | kebab-case.ts (use- prefix) | camelCase | `use-geolocation.ts` | `export function useGeolocation()` |
| Util / Pure fn | kebab-case.ts | camelCase | `format-distance.ts` | `export function formatDistance()` |
| Server Action | kebab-case.ts | camelCase + verb | `search-places.ts` | `export async function searchPlaces()` |
| Route Handler | `route.ts` (고정) | HTTP method | `route.ts` | `export async function GET()` |
| Special files | Next.js 키워드 고정 | default export | `page.tsx`, `layout.tsx` | `export default function Page()` |
| Entity / VO | kebab-case.ts | PascalCase | `place.ts`, `coordinates.ts` | `export class Place`, `export class Coordinates` |
| Port | kebab-case.ts (-port suffix) | PascalCase interface | `place-search-port.ts` | `export interface PlaceSearchPort` |
| Adapter | kebab-case.ts (-adapter suffix) | PascalCase class | `kakao-place-search-adapter.ts` | `export class KakaoPlaceSearchAdapter` |
| Repository | kebab-case.ts (-repository suffix) | PascalCase class | `drizzle-place-repository.ts` | `export class DrizzlePlaceRepository` |
| Type 정의 | kebab-case.ts | PascalCase | `kakao-types.ts` | `export type KakaoDocument` |
| Constants | kebab-case.ts | UPPER_SNAKE_CASE | `map-defaults.ts` | `export const DEFAULT_ZOOM = 3` |
| Test 파일 | `*.test.ts(x)` 또는 `*.spec.ts(x)` | - | `place.test.ts` | - |
| Test 폴더 | `__tests__/` (선택) | - | `application/use-cases/__tests__/` | - |

## 4. 폴더 네이밍 규칙

| 종류 | 규칙 | 예시 |
|------|------|------|
| 일반 폴더 | kebab-case | `place-search`, `use-cases` |
| 라우트 그룹 | `(name)` | `(map)`, `(auth)` |
| 동적 라우트 | `[param]`, `[...catch-all]` | `[placeId]` |
| Private 폴더 (Next.js) | `_name` (underscore) | `_components`, `_actions`, `_lib` |
| Parallel route (Next.js) | `@name` | `@modal` (사용 시) |
| Intercepting route (Next.js) | `(.)`, `(..)` | (사용 시) |

## 5. 3회 룰

같은 모듈을 **3개 이상 라우트에서 import**할 때 승격:
- `app/(map)/_components/button.tsx` (라우트 1개) → 그대로
- 2개 라우트에서 import → 그대로
- 3개째 라우트에서 import 시도 → `src/components/ui/button.tsx`로 이동

## 6. Barrel 금지 예외

- `src/infrastructure/db/schema/index.ts`: Drizzle이 모든 스키마를 한 객체로 받기 위해 필요 (성능 영향 없음, build 타임 1회)
- 그 외 모든 위치에서 barrel 금지

## 7. 절대 경로 (`@/*`)

`tsconfig.json`에 `"paths": { "@/*": ["./src/*"] }` 설정.

```ts
// ✅
import { Place } from '@/domain/place/place';
import { Button } from '@/components/ui/button';

// ❌
import { Place } from '../../../domain/place/place';
```

상대 경로는 같은 폴더 또는 부모 1단계까지만 (`./`, `../`).
