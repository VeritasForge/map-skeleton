# ADR 0001: Hexagonal Architecture (DI Container 생략) 채택

- **Status**: Accepted
- **Date**: 2026-05-15
- **Last Updated**: 2026-05-15 (명명 명료성 보강 — CONTRARIAN 반론 반영)

> **명명 주의**: 이전에 "Lightweight Hexagonal"로 표기했으나, 실제 채택 구조는 **풀 4계층(domain/application/infrastructure/app) + Port/Adapter 패턴**입니다.
> "Lightweight"가 지칭한 유일한 생략은 **DI 컨테이너**(tsyringe/inversify 등)이며, 도메인 객체와 Port interface 사이의 wiring은 단순 factory(`infrastructure/container.ts`)로 처리합니다.
> 따라서 skeleton 단계에 "최소 파일 수" 효과를 기대하지 마세요 — 검색 1개 기능을 위해 약 6~8개 파일이 생성됩니다. 이는 의도된 비용입니다 (외부 시스템 추상화 + 테스트 가능성).
- **Deciders**: Project Owner + AI agent research

## Context

지도 서비스 skeleton 프로젝트의 일관된 아키텍처를 결정해야 함. 후보:
- **DDD (Domain-Driven Design)**: Strategic + Tactical
- **Clean Architecture (Uncle Bob)**: 4-5 레이어
- **Hexagonal Architecture (Ports & Adapters)**
- **Vertical Slice Architecture**
- **Feature-Sliced Design (FSD)**

사용자 요구:
- 막무가내가 아닌 디자인 패턴 기반 재사용/유지보수 가능한 설계
- 일관된 아키텍처
- 외부 시스템(카카오 API, PostgreSQL) 연결

## Decision

**Lightweight Hexagonal (Ports & Adapters) + Server-only DAL + Feature-based 폴더 구조**

- **Hexagonal의 핵심**(Port/Adapter)만 채택. 카카오 API와 PostgreSQL을 추상화
- 도메인은 **Entity + Value Object** 수준만. Aggregate/Domain Event/Saga 등 무거운 DDD 전술 패턴은 도입하지 않음
- **DI 컨테이너 없음**. `infrastructure/container.ts`에서 단순 factory wiring
- 폴더: `domain/`, `application/`, `infrastructure/`, `app/` (presentation), `components/`, `lib/`, `hooks/`

## Consequences

### 긍정적
1. Next.js 공식 DAL 권고와 정합
2. 외부 시스템 교체 가능성 확보 (Kakao → Naver/Google)
3. 테스트 용이 (Port mock)
4. skeleton 단계에 적절한 복잡도

### 부정적
1. 풀 DDD/Clean Architecture 대비 비즈니스 로직 풍부도 표현력 낮음 → 프로젝트 성장 시 점진 도입 가능
2. Aggregate 불변조건 강제력 약함

### 거부된 대안

| 대안 | 거부 이유 |
|------|----------|
| 풀 Clean Architecture | DI 컨테이너 + Controller/Presenter로 boilerplate 폭증 |
| 풀 DDD | 지도 서비스는 read-heavy. Aggregate 불변조건 풍부하지 않음 |
| FSD 6-layer | 프론트엔드 중심 분류로 서버 도메인 추상화 약함 |
| Vertical Slice | 카카오/DB 같은 공유 인프라 중복 위험 |
| 레이어 없는 직접 접근 | 권한 우회 위험, raw row가 client에 누출 |

## References

- [Next.js Docs — Data Security](https://nextjs.org/docs/app/guides/data-security)
- [Clean Architecture in Next.js — nikolovlazar](https://github.com/nikolovlazar/nextjs-clean-architecture)
- [Building a Clean Next.js App with Hexagonal Architecture](https://medium.com/@martin_42533/building-a-clean-next-js-app-with-hexagonal-architecture-and-redux-7c898ac26e66)
- `docs/architecture/hexagonal.md` (상세)
