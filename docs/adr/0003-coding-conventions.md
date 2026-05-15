# ADR 0003: TypeScript / Next.js Coding Conventions

- **Status**: Accepted
- **Date**: 2026-05-15

## Context

모든 코드가 일관된 컨벤션으로 작성되어야 한다. 후보 조합이 많아 결정 필요:
- 폴더: feature-based vs domain-based vs layer-based
- 파일: kebab-case vs PascalCase vs camelCase
- TS: `type` vs `interface`, `enum` 사용 여부
- Linter: ESLint vs Biome
- Export: default vs named

## Decision

상세 룰은 `docs/conventions/typescript.md`, `docs/conventions/nextjs.md`, `docs/conventions/folder-structure.md` 참조.

핵심 요약:
- **파일**: kebab-case 단일 (Next.js special files 제외)
- **export**: named 강제 (special files 제외 default 금지)
- **export 케이스**: 컴포넌트 PascalCase / 함수 camelCase / 상수 UPPER_SNAKE
- **`type` 기본**, `interface`는 라이브러리 공개 API에만
- **`enum` 금지** → `as const` + union
- **`any` 금지** → `unknown` + narrowing
- **Branded types**: `PlaceId`, `Latitude`, `Longitude`
- **`strict` + `noUncheckedIndexedAccess` + `exactOptionalPropertyTypes`**
- **Linter/Formatter**: Biome 2.x 단독 (+ `next lint` 보조)
- **Server Action 반환**: discriminated union `{ ok, data } | { ok, error }`
- **Barrel files 금지**
- **Server Component 기본**, `'use client'`는 leaf 컴포넌트
- **폴더**: `src/` + App Router 내 colocation(`_components/`, `_actions/`) + 전역 `components/`, `lib/`, `hooks/`

## Consequences

### 긍정적
- 강한 타입 안전성 (branded types, strict 옵션)
- 빠른 빌드 (Biome, named exports, barrel 금지)
- React Server Component 이점 극대화

### 부정적
- 학습 곡선 (Branded types, discriminated union)
- Biome가 일부 Next.js 특화 lint 미지원 → `next lint` 보조 필요

## References

- Next.js 공식 [Project Structure](https://nextjs.org/docs/app/getting-started/project-structure)
- Matt Pocock — [Type vs Interface](https://www.totaltypescript.com/type-vs-interface-which-should-you-use)
- `@tsconfig/next-strictest`
- [Biome 공식](https://biomejs.dev/)
- Vercel React Best Practices 스킬
