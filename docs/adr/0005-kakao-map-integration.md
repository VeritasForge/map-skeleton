# ADR 0005: Kakao Map Integration

- **Status**: Accepted
- **Date**: 2026-05-15

## Context

Next.js App Router 환경에서 카카오 맵을 어떻게 통합할지 결정.
- SDK 로드 방식
- 다크 모드 구현 방식
- 장소 검색 API 호출 위치

## Decision

### 1. SDK 로드: `react-kakao-maps-sdk` v1.2.0 + `<Script autoload=false>`

- `app/layout.tsx`에 `<Script src="...&autoload=false" strategy="beforeInteractive" />`
- `useKakaoLoader` 훅으로 컴포넌트에서 로드 대기
- 직접 `window.kakao` 조작 대비 TypeScript strict 친화, 선언적

### 2. 다크 모드: CSS Filter

```css
.kakao-map-dark {
  filter: invert(1) hue-rotate(180deg) brightness(0.95) saturate(0.85);
}
.kakao-map-dark img,
.kakao-map-dark .info-window {
  filter: invert(1) hue-rotate(180deg);  /* 역필터로 마커/오버레이 복원 */
}
```

- 카카오 공식 다크 타일 미제공 (2026-05 확인)
- 커스텀 vector tile 사용 시 카카오 POI/도로명 데이터 손실
- **본 skeleton 단계에서 채택한 경로**이며, "유일한 실용적 경로"는 아닙니다 (아래 대안 검토 참조)

#### 검토한 대안 (CONTRARIAN 반론 반영)

| # | 대안 | 장점 | 단점 | 채택 여부 |
|---|------|------|------|----------|
| A | **CSS filter 다크 모드** (채택) | 카카오 데이터(POI, 도로명) 그대로. 가장 빠른 구현 | 한글 라벨 가독성 저하, GPU 합성 비용 2배, 카카오 로고 가시성 약관 리스크 | ✅ Skeleton 단계 |
| B | **UI 셸만 다크, 지도 타일은 라이트 유지** (map.kakao.com 실제 방식) | 가독성 100%, 약관 안전, GPU 비용 0 | 사용자 요구 "다크 모드" 부분 충족만 — 컨텍스트 단절감 | ⏸️ 사용자 요구 재확인 시 전환 가능 |
| C | **MapLibre + OSM 다크 타일로 카카오 대체** | 진짜 다크 모드 타일 | 카카오 POI/도로명 데이터 손실, 한국 지역 디테일 약함, SDK 재구현 필요 | ❌ 카카오 데이터 핵심 가치 손실 |
| D | **다크 모드 비제공** | 가장 단순 | 사용자 명시 요구 위반 | ❌ 요구 위반 |

**채택 사유**: 사용자가 "다크 모드로 해줄 것"을 명시했고, 카카오 POI/도로명 데이터를 유지하는 옵션은 A뿐입니다. 가독성/약관 문제는 **skeleton 단계 한정 절충**이며, production에서 사용자 피드백 후 B로 전환하는 것이 합리적 경로입니다.

### 3. 장소 검색: 서버 Route Handler에서 REST API

- `app/api/places/search/route.ts`에서 호출
- `KAKAO_REST_API_KEY`로 인증 (서버 전용)
- 클라이언트 SDK `kakao.maps.services.Places().keywordSearch()` **금지**

**근거**:
- 카카오 공식: "Local API는 REST API로만 사용 가능, Admin/REST 키는 서버에서만 보관"
- JS SDK Places도 동작하지만 같은 데이터 소스를 다른 키로 노출 → 보안/관측성 일관성 저해
- Hexagonal Architecture의 Port/Adapter 분리에 서버 Adapter가 맞음

## Consequences

### 긍정적
- 키 보안 강화 (`KAKAO_REST_API_KEY`는 서버에서만)
- TypeScript 타입 안전성 (react-kakao-maps-sdk 내장 타입)
- 일관된 Hexagonal 패턴

### 부정적
- CSS filter는 마커/POI 라벨 색상 반전 → 역필터로 복원 필요
- 확대/스크롤 시 GPU filter 비용 (대형 컨테이너) → `will-change: filter` 추가
- 카카오 자체 컨트롤 UI(줌 버튼, 로고)도 반전 → 개별 역필터로 복원

## 알려진 제약

| 제약 | 영향 | 대응 |
|------|------|------|
| Quota | 100,000건/일 무료, 초과 시 건당 2원 | 클라이언트 debounce(300ms) + 서버 60초 fetch cache + 동일 키워드 dedupe |
| `page × size ≤ 45` | 무한 스크롤 한계 | `is_end` 또는 page=45 도달로 종료 판단 |
| Strict Mode 이중 마운트 | SDK 중복 로드 위험 | `useKakaoLoader` 내부 멱등 처리됨, 직접 로드 시 ref 가드 |
| 카카오 로고/저작권 | 약관상 가시성 필수 | filter 후에도 보이도록 역필터 |
| CSS filter 누출 | 모달/툴팁에 영향 | `position: fixed` 모달은 portal 처리 |

## 환경 변수

| 변수 | 위치 | 노출 |
|------|------|------|
| `NEXT_PUBLIC_KAKAO_MAP_JS_KEY` | `.env.local` | 클라이언트 OK (도메인 화이트리스트로 보호) |
| `KAKAO_REST_API_KEY` | `.env.local` | **서버 전용**. `NEXT_PUBLIC_` prefix 금지 |

## References

- [Kakao Developers — Local REST API](https://developers.kakao.com/docs/latest/ko/local/dev-guide)
- [react-kakao-maps-sdk](https://github.com/JaeSeoKim/react-kakao-maps-sdk)
- [Stamen — Map Dark Mode CSS](https://stamen.com/more-ways-to-make-your-maps-go-dark-mode/)
