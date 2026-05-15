# Map Service (Skeleton)

카카오 맵 기반 지도 서비스의 skeleton 프로젝트. `https://map.kakao.com` 과 유사한 화면(다크 모드) + 장소 검색 기능.

## Tech Stack

- **Next.js 15** App Router + **TypeScript 5.x** (strict)
- **PostgreSQL 16** (Docker, port `5434`) + **Drizzle ORM**
- **react-kakao-maps-sdk** (지도) + Kakao Local REST API (장소 검색)
- **Biome** (lint/format), **Vitest 4** + **Playwright** + **MSW** + **PGlite** (test)

## Quick Start

```bash
# 1. PostgreSQL 기동
docker compose up -d

# 2. 환경 변수 (.env.local — 미리 작성 필요)
#    NEXT_PUBLIC_KAKAO_MAP_JS_KEY=<JavaScript 키>
#    KAKAO_REST_API_KEY=<REST API 키>
#    DATABASE_URL=postgresql://map_user:map_password@localhost:5434/map_skeleton

# 3. 의존성 설치 + dev 서버
pnpm install
pnpm dev
```

브라우저에서 `http://localhost:3000` 접속.

## For AI Agents

본 프로젝트의 코딩 룰/아키텍처 결정 사항은 **모두 [`AGENTS.md`](./AGENTS.md)** 에 정의되어 있습니다.

- `CLAUDE.md`, `.github/copilot-instructions.md`는 `AGENTS.md`의 심링크입니다.
- 상세 룰은 `docs/architecture/`, `docs/conventions/`, `docs/adr/`에 분할.
- 새 작업 시작 전 **반드시** `AGENTS.md`를 먼저 읽으세요.

## Architecture

- **Lightweight Hexagonal (Ports & Adapters)** — 외부 시스템 추상화
- **Feature-based 폴더 구조** — Next.js App Router colocation
- **TDD** — Outside-In + Inside-Out, 3 카테고리 룰 (`[Happy]` / `[Boundary]` / `[Error]`)

상세: [`docs/architecture/hexagonal.md`](./docs/architecture/hexagonal.md), [`docs/adr/`](./docs/adr/)

## License

Skeleton 단계. License 미정.
