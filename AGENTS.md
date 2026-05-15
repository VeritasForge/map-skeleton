# Map Service — Agent Instructions

본 파일은 모든 AI 코딩 에이전트(Claude Code, Cursor, GitHub Copilot, Codex, Gemini, Windsurf 등)가 읽는 **Single Source of Truth (SSOT)** 입니다.
`CLAUDE.md`, `.github/copilot-instructions.md`는 이 파일의 심링크입니다. 내용은 여기에만 작성하세요.

---

## 1. Project Overview

- **무엇**: 카카오맵 기반 지도 서비스 skeleton. `map.kakao.com`과 유사한 화면(다크 모드) + 장소 검색.
- **현재 단계**: skeleton. 보안/배포 관련 코드는 작성하지 않음.
- **루트**: `/Users/cjynim/lab/map`

## 2. Tech Stack

| 영역 | 선택 | 이유 |
|------|------|------|
| 언어 | TypeScript 5.x (strict + `noUncheckedIndexedAccess` + `exactOptionalPropertyTypes`) | 타입 안전성 |
| 프레임워크 | Next.js 15 App Router | RSC + Server Actions + Route Handlers |
| 패키지 매니저 | pnpm | 빠른 설치, 디스크 효율 |
| ORM | Drizzle ORM | PostGIS 1급 지원 + PlanetScale 백킹 + Edge 친화 |
| DB | PostgreSQL 16 (Docker) | `docker compose up -d`로 기동 (port 5434) |
| 지도 SDK | `react-kakao-maps-sdk` v1.2.0 | TypeScript 타입 내장 + 선언적 컴포넌트 |
| 다크 모드 | CSS `filter: invert(1) hue-rotate(180deg)` + 마커 역필터 | 카카오 공식 다크 타일 미제공 |
| 장소 검색 | Kakao Local REST API (Route Handler에서 호출, REST 키 서버 전용) | 보안 + Hexagonal Adapter 일관성 |
| 린터/포매터 | Biome 2.x | ESLint+Prettier 단일 대체 |
| 테스트 (Unit/Integration) | Vitest 4 + React Testing Library 16 | 빠른 ESM 러너 |
| 테스트 (E2E) | Playwright 1.5 | 다중 브라우저, Cypress 대비 우위 |
| 테스트 (API Mock) | MSW 2 | 브라우저/노드 단일 핸들러 |
| 테스트 (DB) | PGlite (단위/통합), Testcontainers (Pre-prod) | Docker 없이 빠른 격리 |
| Mutation Testing | Stryker (도메인 모듈 nightly) | 의미 있는 커버리지 |

## 3. Commands

```bash
pnpm install           # 의존성 설치
pnpm dev               # Next.js dev 서버 (http://localhost:3000)
pnpm build             # 프로덕션 빌드
pnpm lint              # Biome check (자동 수정 포함)
pnpm typecheck         # tsc --noEmit
pnpm test              # Vitest 단위/통합 (watch: pnpm test --watch)
pnpm test:e2e          # Playwright E2E
pnpm test:cov          # Vitest + coverage report

docker compose up -d   # PostgreSQL 16 컨테이너 기동 (port 5434)
docker compose down    # 컨테이너 중지
pnpm db:generate       # Drizzle 스키마 → migration SQL 생성
pnpm db:migrate        # migration 적용
pnpm db:studio         # Drizzle Studio (DB 브라우저)
```

## 4. Architecture (요약)

**Lightweight Hexagonal (Ports & Adapters) + Server-only DAL + Feature-based 폴더 구조.**

```
src/
├── domain/             # 순수 TS. 외부 의존성 0. Entity, VO, Domain Error.
├── application/        # Use Case + Port 인터페이스. 'server-only'.
│   ├── ports/
│   └── use-cases/
├── infrastructure/     # Adapter 구현. Drizzle, Kakao SDK 등 직접 사용.
│   ├── kakao/
│   ├── db/
│   └── container.ts   # 단순 factory wiring (DI 컨테이너 X)
├── app/                # Next.js App Router. presentation.
│   ├── (map)/         # 라우트 그룹
│   ├── api/           # Route Handlers (외부 API 진입점)
│   └── layout.tsx
├── components/         # 3개 이상 라우트 공유 UI
│   ├── ui/            # 디자인 시스템 원자
│   └── map/           # 지도 도메인 공유 컴포넌트
├── lib/                # 순수 함수, SDK 래퍼
├── hooks/              # 전역 client hooks (use- prefix)
├── types/              # 전역 타입 (branded types 등)
└── styles/
```

**의존성 규칙**: `domain` ← `application` ← `infrastructure`, `app/` → `application` only. `app/`은 `infrastructure`를 직접 import 금지 (반드시 `container.ts` 경유).

**상세**: `@docs/architecture/hexagonal.md`, `@docs/adr/0001-architecture.md`.

## 5. Coding Conventions (요약)

- 파일: **kebab-case** (`place-detail.tsx`). Next.js special files(`page.tsx`, `layout.tsx`, `error.tsx`, `not-found.tsx`, `route.ts`)만 키워드 고정.
- export: **named export 강제**. Next.js special files만 default export.
- export 케이스: 컴포넌트 PascalCase / 함수 camelCase / 상수 UPPER_SNAKE.
- `type` 기본, `interface`는 라이브러리 공개 API에만.
- `enum` **금지** → `as const` 객체 + union 추출.
- `any` **금지** → `unknown` + narrowing.
- Branded types: `PlaceId`, `Latitude`, `Longitude`, `Coordinates`.
- Server Action 반환: `{ ok: true; data: T } | { ok: false; error: E }` discriminated union (neverthrow 금지 — 직렬화 불가).
- `'use client'`는 **leaf 컴포넌트**에 최대한 가깝게.
- Server Component에서 데이터 페치 (`React.cache` 활용). client에서 `useEffect` fetch는 금지.
- Barrel files (`index.ts` re-export) **금지**.
- import 정렬: external → `@/...` → 상대 경로. `import type` 분리.

**상세**: `@docs/conventions/typescript.md`, `@docs/conventions/nextjs.md`, `@docs/conventions/folder-structure.md`, `@docs/adr/0003-coding-conventions.md`.

## 6. Testing — TDD (핵심)

**모든 RED phase는 3 카테고리 ≥1개씩 포함.** PR에서 라벨링 강제.

| 카테고리 | 검증 대상 | 예시 |
|---------|---------|------|
| `[Happy]` | 정상 흐름 | 유효 키워드로 장소 검색 결과 반환 |
| `[Boundary]` | 경계/엣지 | 빈 문자열, `null`, 최대 길이, 페이지 경계 |
| `[Error]` | 예외/에러 | API 타임아웃, quota 초과, 잘못된 입력 |

- 사이클: **RED → GREEN → REFACTOR**. RED 없이 GREEN 진입 금지.
- 학파: Outside-In (London, mock 외부 경계) + Inside-Out (Detroit, 도메인 실제 객체).
- Pyramid: **Testing Trophy** (Static 10% / Unit 30% / Integration 50% / E2E 10%).
- 도메인 객체는 mock 금지. 외부 어댑터(Kakao API, DB)만 mock 또는 MSW/PGlite.
- 단순 보관 Task에 `[Error]` 부재 허용 시, **사유 명시 필수**.

**상세**: `@docs/conventions/testing.md`, `@docs/adr/0004-tdd.md`.

## 7. Domain

- 글로서리: `@docs/domain/glossary.md` (Place, Coordinates, PlaceCategory, PlaceSearchQuery 등)
- 비즈니스 룰: skeleton 단계에서는 최소 (장소 검색만)

## 8. Agent Behavior Rules — 반드시 준수

1. **작업 완료 전 검증 명령 통과**: `pnpm lint && pnpm typecheck && pnpm test`. 실패 시 task 완료 금지.
2. **TDD 사이클 준수**: RED phase에 3 카테고리 테스트 작성 → 실패 확인 → 최소 GREEN → REFACTOR. 사이클 누락 금지.
3. **컨벤션 우선 확인**: 새 파일 작성 전 `Grep`/`Read`로 기존 패턴 확인. 의심되면 `@docs/conventions/`를 다시 읽기.
4. **Vercel 가이드 강제**: Next.js 코드는 `vercel-react-best-practices`, `vercel-composition-patterns`, `compound-engineering:ce-frontend-design` 스킬을 호출하여 가이드 준수.
5. **ADR 기록**: 새 외부 의존성 추가 또는 아키텍처 변경 시 `docs/adr/NNNN-*.md`로 기록.
6. **rl-verify**: 의미 있는 단위 작업 완료 시 `/rl-verify` 호출하여 기술적 정확성/실현 가능성 검증. 합의 불충족 시 보완 후 재실행.
7. **skeleton 단계**: 인증/인가, 배포 자동화, 로깅/모니터링은 **작성 금지**.
8. **카카오 키 보안**: `KAKAO_REST_API_KEY`는 **절대** `NEXT_PUBLIC_` prefix 금지. Route Handler/Server Action에서만 사용. `NEXT_PUBLIC_KAKAO_MAP_JS_KEY`는 도메인 화이트리스트로 보호.
9. **다크 모드 일관성**: 지도 외 UI는 Tailwind `zinc-950`/`zinc-900`/`zinc-800` 팔레트. 액센트는 `yellow-400`.

## 9. Don'ts (안티패턴)

- README.md를 룰 파일로 사용하지 말 것 (사람용)
- 룰을 여러 파일에 복붙하지 말 것 (이 파일이 SSOT, 다른 파일은 심링크)
- `'use client'`를 page/layout 최상위에 두지 말 것
- `enum`, `any`, default export(special files 제외), barrel file 사용 금지
- Server Action에서 `throw new Error('msg')`로 client에 노출 금지 → discriminated union
- Server Component에서 카카오 API 직접 `fetch` 호출 금지 → use case 경유
- 클라이언트 번들에 `KAKAO_REST_API_KEY` 노출 금지
- Snapshot 테스트 남용 금지 (직렬화 출력 외)
- DB mock 금지 (PGlite 사용)
- `app/`에서 `infrastructure` 직접 import 금지 (container 경유)
- Cypress, Jest 신규 채택 금지 (Playwright, Vitest로)
- Prisma 등 다른 ORM 사용 금지 (Drizzle 일관성)

## 10. References

- 글로벌 응답 가이드라인: `~/.claude/CLAUDE.md` (한국어, 단계별 설명, 시각화 등)
- 본 SSOT가 글로벌 룰을 override하는 경우 명시적으로 표기. 현재까지 override 없음.
