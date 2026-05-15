# 수렴 검증 플랜 — Map Service Skeleton 완료조건

## 대상
지도 서비스 skeleton 프로젝트 (`/Users/cjynim/lab/map`) — 사용자 정의 완료 조건 6개 항목과 7개 검증 포인트.

## Tier
**Tier 3 (심층 검증)** — 근거:
- 시스템 전체 영향 (Hexagonal Architecture 채택, 모든 후속 코드의 skeleton)
- 되돌리기 어려운 결정 (ORM 선택 = Drizzle, 카카오 맵 통합 방식, 다크 모드 CSS filter)
- 외부 사실 확인 필요 (Drizzle vs Prisma 정량 데이터, 카카오 Local API spec, Next.js 15 best practice)
- 라이브러리 정량 1위(Prisma)와 채택(Drizzle)이 불일치 → 정당성 재검증 필수

## 검증 항목
| # | 항목 | 검증 방법 | 사용 Agent/Skill |
|---|------|---------|----------------|
| 1 | 아키텍처 결정의 기술적 타당성 (Hexagonal + DAL 매핑) | 코드/문서 cross-check + 외부 best practice 비교 | ce-architecture-strategist |
| 2 | 코드 정확성 (도메인 + Adapter + Route Handler) | 47 tests + 실제 동작 + 의존성 방향 검증 | ce-correctness-reviewer |
| 3 | TDD 3 카테고리 룰 일관성 | 모든 RED 테스트 라벨링 검증 | ce-testing-reviewer |
| 4 | ORM 선택 정당성 ("가장 널리 사용" 기준 vs 활력도) | 정량 데이터 재확인 + 의사결정 트레이드오프 | ce-best-practices-researcher |
| 5 | 카카오 맵 다크모드 CSS filter 실효성 | 알려진 한계 + 대안 비교 + 실제 렌더 결과 | ce-best-practices-researcher (병합) |
| 6 | skeleton 단계 적정성 (over-engineering) | YAGNI 위반 발견, 단순화 가능성 | ce-code-simplicity-reviewer |
| 7 | 완료 조건 6개 항목 충족 (장소 검색, 다크 모드 등) | 종합 평가 | ce-adversarial-document-reviewer (CONTRARIAN) |

## 검증 관점 및 Agent 할당
| 관점 | 역할 | 사용 Agent | 필수 여부 |
|------|------|----------|---------|
| 아키텍처 타당성 | ARCHITECT | `compound-engineering:ce-architecture-strategist` | 권장 |
| 코드 정확성 | (CORRECTNESS) | `compound-engineering:ce-correctness-reviewer` | 권장 |
| TDD 적용 일관성 | (TESTING) | `compound-engineering:ce-testing-reviewer` | 권장 |
| 단순성/YAGNI | SIMPLIFIER | `compound-engineering:ce-code-simplicity-reviewer` | 권장 |
| 반론/적대적 검토 | CONTRARIAN | `compound-engineering:ce-adversarial-document-reviewer` | **필수** |
| 외부 사실 확인 | RESEARCHER | `compound-engineering:ce-best-practices-researcher` | **필수** |
| 종합 판정 | EVALUATOR | main agent (직접 종합) | **필수** |

## 수렴/완료 기준
- [ ] Tier 3: 모든 발견사항의 안정 카운터 >= 3 (판정 라벨 3회 연속 동일)
- [ ] 새로운 발견 0건
- [ ] CONTESTED 항목 0건
- [ ] 사용자 정의 완료 조건 6개 항목 모두 PASS

## 하지 말 것
- 검증 대상 코드/문서를 임의로 수정하지 마 (개선 필요 시 별도 Task 추가 후 반영)
- 추측으로 "수렴했다"고 판단하지 마 — 실제 비교 근거 필요
- 사용자 동의 없이 비가역 변경 금지 (단, 사용자가 명시적으로 자율 진행 지시함)
