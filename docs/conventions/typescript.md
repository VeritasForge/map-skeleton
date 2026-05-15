# TypeScript Conventions

본 프로젝트 TypeScript 작성 규칙. 모든 코드는 이 컨벤션을 따라야 하며, 새 파일 작성 전 본 문서를 읽고 확인할 것.

## 1. tsconfig.json 핵심 옵션 (강제)

```json
{
  "compilerOptions": {
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true,
    "noImplicitOverride": true,
    "noFallthroughCasesInSwitch": true,
    "useUnknownInCatchVariables": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "forceConsistentCasingInFileNames": true
  }
}
```

- `strict: true`만으로 충분하지 않음. 위 옵션 모두 켤 것.
- `noUncheckedIndexedAccess`: `arr[i]` 결과는 `T | undefined`로 좁힘 → narrowing 강제.
- `exactOptionalPropertyTypes`: `{ x?: string }` 에 `{ x: undefined }` 대입 금지.

## 2. 타입 선언 — `type` vs `interface`

| 선택 | 사용처 |
|------|--------|
| `type` (기본) | 거의 모든 경우 — 도메인 모델, props, 유니온, 함수 시그니처 |
| `interface` | 외부 라이브러리 공개 API, 의도적으로 declaration merging이 필요한 경우 |

**이유**: declaration merging은 의도하지 않은 확장의 원인이 됨 (Matt Pocock, Total TypeScript 권고).

```ts
// ✅ 권장
type Place = {
  readonly id: PlaceId;
  readonly name: string;
  readonly coordinates: Coordinates;
};

// ❌ 비권장 (특별한 이유 없으면)
interface Place {
  id: PlaceId;
  name: string;
}
```

## 3. `enum` 금지 — `as const` + 유니온

```ts
// ❌ 금지
enum PlaceCategory {
  Restaurant = 'FD6',
  Cafe = 'CE7',
}

// ✅ 권장
export const PLACE_CATEGORY = {
  RESTAURANT: 'FD6',
  CAFE: 'CE7',
  CONVENIENCE: 'CS2',
} as const;

export type PlaceCategory = (typeof PLACE_CATEGORY)[keyof typeof PLACE_CATEGORY];
// 'FD6' | 'CE7' | 'CS2'
```

**이유**: `enum`은 런타임 코드 생성, tree-shaking 방해, const enum과 혼란.

## 4. `any` 금지 — `unknown` + narrowing

```ts
// ❌ 금지
function parse(data: any) { return data.foo; }

// ✅ 권장
function parse(data: unknown): string {
  if (typeof data === 'object' && data !== null && 'foo' in data && typeof data.foo === 'string') {
    return data.foo;
  }
  throw new TypeError('Invalid input');
}

// ✅ 더 권장 — zod schema
const Schema = z.object({ foo: z.string() });
function parse(data: unknown) { return Schema.parse(data).foo; }
```

## 5. Branded Types — 도메인 식별자 강제 (도입 예정)

> **현재 상태 (2026-05)**: 본 skeleton에는 적용하지 않음. 도메인이 작아 swap 실수 위험이 낮고, `Coordinates.of(lat, lng)` 생성 시 런타임 검증으로 대부분의 오류를 잡고 있음.
>
> **도입 트리거**: 도메인 모델이 늘어나 동일 primitive 타입(특히 string id) 식별자가 2종 이상 등장하거나, 좌표를 직접 인자로 받는 함수가 늘어날 때.

위경도/ID는 그냥 `number`/`string`을 쓰면 실수로 swap됨. branded types로 컴파일 타임에 차단할 수 있음.

```ts
// (도입 시) src/types/place.ts
declare const brand: unique symbol;
type Brand<T, B> = T & { readonly [brand]: B };

export type PlaceId = Brand<string, 'PlaceId'>;
export type Latitude = Brand<number, 'Latitude'>;
export type Longitude = Brand<number, 'Longitude'>;

export function asPlaceId(s: string): PlaceId {
  if (!/^\d+$/.test(s)) throw new Error('Invalid PlaceId');
  return s as PlaceId;
}

export function asLatitude(n: number): Latitude {
  if (n < -90 || n > 90) throw new RangeError('Latitude must be in [-90, 90]');
  return n as Latitude;
}
```

## 6. 에러 처리 — Discriminated Union (Server Action용)

```ts
// src/types/api.ts
export type ActionResult<T, E = string> =
  | { ok: true; data: T }
  | { ok: false; error: E };

// 사용
export async function searchPlaces(fd: FormData): Promise<ActionResult<Place[]>> {
  try {
    const data = await searchUseCase(...);
    return { ok: true, data };
  } catch (err) {
    console.error(err);
    return { ok: false, error: 'KAKAO_API_ERROR' };
  }
}
```

**이유**: `neverthrow`의 `Result` 클래스 인스턴스는 React가 client로 직렬화할 때 메서드가 사라짐. discriminated union이 RSC 호환.

## 7. Import 순서 (Biome `organizeImports` 자동 정렬)

```ts
// 1. Node built-in
import { readFile } from 'node:fs/promises';

// 2. External
import { z } from 'zod';
import { type ReactNode } from 'react';

// 3. Internal alias (@/*)
import { searchPlacesByKeyword } from '@/infrastructure/container';
import type { Place } from '@/domain/place/place';

// 4. 상대 경로
import { MapView } from './_components/map-view';
```

- `import type` 분리 강제 (`@typescript-eslint/consistent-type-imports` 또는 Biome `useImportType`).

## 8. Export — Named 강제

```ts
// ✅ 권장
export function PlaceCard({ place }: PlaceCardProps) { ... }
export type PlaceCardProps = { place: Place };

// ❌ 금지 (special files 제외)
export default function PlaceCard() { ... }
```

**예외**: Next.js `page.tsx`, `layout.tsx`, `error.tsx`, `not-found.tsx`, `loading.tsx`, `template.tsx`, `route.ts`, `next.config.ts`는 `default` 필수.

## 9. Barrel Files 금지

```ts
// ❌ src/components/ui/index.ts 만들지 말 것
export * from './button';
export * from './input';

// ✅ 직접 경로
import { Button } from '@/components/ui/button';
```

**이유**: barrel은 Next.js 빌드 시 전체 평가 → 번들 크기/속도 저하.

## 10. 안티패턴 요약

| 안티패턴 | 대체 |
|----------|------|
| `enum X { ... }` | `as const` 객체 + union 추출 |
| `any` | `unknown` + narrowing |
| `interface` 기본 사용 | `type` 기본 |
| default export (special files 외) | named export |
| `index.ts` barrel re-export | 직접 경로 |
| `params.lat: number` 그대로 사용 | `Latitude` branded |
| `throw new Error('msg')` (Server Action) | discriminated union |
| `process.env.X` 직접 참조 | `lib/env.ts`에서 zod 검증 |
| catch에서 `e: any` | `e: unknown` + `instanceof` narrowing |

## 11. 출처

- TypeScript 공식 핸드북
- Matt Pocock — [Type vs Interface](https://www.totaltypescript.com/type-vs-interface-which-should-you-use)
- `@tsconfig/next-strictest` npm 패키지
- Vercel React Best Practices 스킬 (`bundle-barrel-imports`, `server-serialization`)
