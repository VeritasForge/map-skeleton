# Testing & TDD

본 프로젝트의 모든 코드는 **TDD (Test-Driven Development)** 로 작성됩니다.

## 1. TDD 원칙 (5룰)

| # | 룰 | 강제 방식 |
|---|----|----------|
| R1 | **RED → GREEN → REFACTOR** 사이클 준수. 실패 테스트 없이 프로덕션 코드 작성 금지 | pre-commit + PR 템플릿 |
| R2 | **3-카테고리 룰**: RED는 `[Happy]` `[Boundary]` `[Error]` 각 ≥1개 (사유 명시 시 면제) | PR description 강제 |
| R3 | **Outside-In Acceptance First**: 새 기능은 E2E(실패) → Integration(실패) → Unit(실패) 순으로 RED | 기능 이슈 템플릿 |
| R4 | **Behavior over Implementation**: `expect(result).toEqual(...)` 위주. mock 검증은 외부 어댑터 경계에서만 | code review |
| R5 | **Meaningful Coverage**: line 80% (도메인 90%) + 도메인 mutation score 60%+ | CI gate |

## 2. Testing Trophy (Kent C. Dodds)

```
            ┌──────────┐
           /    E2E     \         10% — Playwright (핵심 시나리오 5-8개)
          /──────────────\
         / Integration    \       50% — Vitest + RTL + MSW + PGlite
        /──────────────────\
       /       Unit         \     30% — Vitest (Entity, VO, 순수 함수)
      /──────────────────────\
     /        Static          \   10% — TypeScript strict + Biome + tsc --noEmit
    └──────────────────────────┘
```

**Test Pyramid**가 아닌 **Testing Trophy** 채택. App Router에서 RSC + Server Action으로 프론트/백 경계가 좁아져 단위만으로는 회귀 잡기 어려움.

## 3. 3 카테고리 룰 (필수)

모든 RED phase의 테스트 케이스는 다음 카테고리에서 **각각 최소 1개**:

| 카테고리 | 검증 대상 | 예시 (장소 검색) |
|---------|----------|----------------|
| `[Happy]` | 정상 흐름 (정상 입력 → 정상 출력) | "강남역" 검색 → 결과 배열 반환 |
| `[Boundary]` | 경계/엣지 케이스 | 빈 문자열, 최대 길이(50자), 페이지 1/45 경계, 좌표 -90/90 경계 |
| `[Error]` | 예외/에러 케이스 | API 401, quota 초과, network timeout, 잘못된 응답 형식 |

**규칙**:
- Happy만으로 PR 머지 금지. 카테고리 누락 시 review에서 차단.
- 코드가 분기하는 모든 입력 영역에서 boundary 1개 이상 (truthy/falsy, optional 인자의 null/실제 값, 컬렉션의 빈/단일/다수).
- 명시적으로 catch하는 모든 예외 타입 **각각** 1개 (`catch (KakaoApiQuotaError | KakaoApiTimeoutError)`이면 2개).
- 자연스럽게 부재한 케이스(단순 보관 Task 등)는 PR에 **사유 명시 필수**.

### 예시: SearchPlacesUseCase

```ts
import { describe, it, expect, vi } from 'vitest';

describe('SearchPlacesUseCase', () => {
  // [Happy]
  it('[Happy] 키워드 "강남역"으로 결과를 반환한다', async () => {
    const port = { search: vi.fn().mockResolvedValue([gangnam]) };
    const useCase = makeSearchPlacesByKeyword({ placeSearch: port });
    expect(await useCase('강남역')).toEqual([gangnam]);
  });

  // [Boundary] 빈 입력
  it('[Boundary] 빈 키워드는 빈 배열을 반환한다', async () => {
    const port = { search: vi.fn() };
    const useCase = makeSearchPlacesByKeyword({ placeSearch: port });
    expect(await useCase('  ')).toEqual([]);
    expect(port.search).not.toHaveBeenCalled();
  });

  // [Boundary] 최대 길이
  it('[Boundary] 50자 키워드도 정상 처리한다', async () => {
    const port = { search: vi.fn().mockResolvedValue([]) };
    const useCase = makeSearchPlacesByKeyword({ placeSearch: port });
    await useCase('a'.repeat(50));
    expect(port.search).toHaveBeenCalledWith(
      expect.objectContaining({ query: 'a'.repeat(50) }),
    );
  });

  // [Error] 외부 API 에러 전파
  it('[Error] KakaoApiError는 그대로 throw 된다', async () => {
    const port = { search: vi.fn().mockRejectedValue(new KakaoApiError(502, 'down')) };
    const useCase = makeSearchPlacesByKeyword({ placeSearch: port });
    await expect(useCase('카페')).rejects.toThrow(KakaoApiError);
  });
});
```

## 4. 도구 스택

| 영역 | 도구 | 비고 |
|------|------|------|
| 러너 | **Vitest 4** | watch 모드 8x 빠름, ESM 네이티브 |
| Component | **React Testing Library 16** | behavior-first |
| Server Component | `await Component(props)` 또는 Playwright | RTL `render()`로 async RSC 불가 |
| E2E | **Playwright 1.5** | 다중 브라우저, 무료 WebKit |
| API mock | **MSW 2** | 브라우저(`msw/browser`) + 노드(`msw/node`) 단일 핸들러 |
| DB | **PGlite** (단위/통합), **Testcontainers** (Pre-prod) | WASM Postgres, Docker 불필요 |
| Coverage | Vitest v8 provider | 내장 |
| Mutation | **Stryker** (도메인 nightly) | meaningful coverage 신호 |
| Pre-commit | Husky + lint-staged | staged 파일만 검증 |

## 5. 레이어별 테스트 전략

| 레이어 | 종류 | 외부 의존성 | 3 카테고리 |
|--------|------|------------|----------|
| `domain/` | Pure Unit | 없음 | **필수 3개** |
| `application/` (Use Case) | Sociable Unit (port mock) | Port를 `vi.fn()`으로 stub | **필수 3개** |
| `infrastructure/` (Adapter) | Integration | PGlite, MSW로 카카오 가로채기 | [Happy] + [Error] 필수, [Boundary] 권장 |
| `app/` Client Component | Component Test | MSW | 3개 권장 |
| `app/` Server Component | Async function test | MSW (node) | [Happy] + [Error] |
| `app/` Server Action | Integration | PGlite | **필수 3개** |
| User Journey | E2E | dev server + MSW | [Happy] 위주 (5-8개) |

## 6. 안티패턴

| 안티패턴 | 이유 | 대체 |
|----------|------|------|
| `[Happy]`만 작성하고 GREEN 진입 | 회귀 위험 폭증 | 3 카테고리 RED 강제 |
| `expect(component.state.x).toBe(1)` | 구현 디테일 결합 | `expect(screen.getByText('1 places found'))` |
| `vi.mock('@/db')` | 실제 SQL 미검증 | PGlite로 실제 쿼리 |
| RSC를 `render()` 호출 | jsdom 동작 안 함 | `await Component(props)` 또는 Playwright |
| Snapshot 남용 | 의도 없는 변경에 깨짐 | 직렬화 출력에만 제한 |
| Cypress 신규 채택 | 멀티 origin/탭 미지원 | Playwright |
| Jest 신규 채택 | ts-jest 오버헤드 | Vitest |
| Coverage 100% 신화 | assertion 없는 테스트도 카운트 | mutation score로 검증 |

## 7. CI/CD Gate

```yaml
# GitHub Actions (예시)
- run: pnpm typecheck              # static
- run: pnpm lint                   # Biome
- run: pnpm test --coverage        # unit + integration
- run: pnpm test:e2e               # Playwright (sharded)
- name: Coverage gate
  run: pnpm exec vitest run --coverage.thresholds.lines=80 --coverage.thresholds.branches=75
```

| 단계 | 임계치 |
|------|--------|
| pre-commit | staged 파일 lint + typecheck |
| pre-push | `vitest run --changed origin/main` |
| PR CI | line 80% / branch 75% / 도메인 90% 미달 시 차단 |
| PR 템플릿 | `[ ] [Happy]` `[ ] [Boundary]` `[ ] [Error]` 체크박스 |
| Nightly | Stryker mutation (도메인 only). 60% 미만 시 Slack 알림 |
| Deploy gate | Playwright smoke (3개 시나리오) |

## 8. 12살 비유

> 자동차를 만들 때 **시동 거는 부분(Happy)** 만 테스트하면 안 됨.
> **연료 0일 때(Boundary)**, **연료가 -10일 때(Error)** 도 함께 테스트해야 진짜 안전한 차.
> 카카오 API도 마찬가지: 정상 응답뿐 아니라 timeout, quota 초과, 잘못된 키워드까지 모두 시나리오.

## 9. 출처

- Kent Beck — *Test-Driven Development: By Example*
- Kent C. Dodds — [Testing Trophy](https://kentcdodds.com/blog/the-testing-trophy-and-testing-classifications)
- Martin Fowler — [Is TDD Dead?](https://martinfowler.com/articles/is-tdd-dead/)
- Next.js — [Testing with Vitest](https://nextjs.org/docs/app/guides/testing/vitest)
- Aurora Scharff — [Testing Async RSCs with RTL and Vitest](https://aurorascharff.no/posts/running-tests-with-rtl-and-vitest-on-internationalized-react-server-components-in-nextjs-app-router/)
- Local skill: `/Users/cjynim/.claude/skills/testing-architecture/SKILL.md`
- 본 프로젝트 글로벌 룰: `~/.claude/CLAUDE.md` (3 카테고리 룰 원본)
