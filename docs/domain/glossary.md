# Domain Glossary

본 프로젝트의 핵심 도메인 용어 정의. 새 도메인 모델 추가 시 본 파일을 업데이트.

## Place (장소)

지도 위 한 지점에 위치한 실제 장소. 카카오 Local API의 `documents[i]`와 1:1 대응.

```ts
type Place = {
  readonly id: PlaceId;
  readonly name: string;
  readonly address: string;          // road_address_name | address_name fallback
  readonly coordinates: Coordinates;
  readonly category?: PlaceCategory;
  readonly phone?: string;
  readonly distanceMeters?: number;  // 기준점 제공 시
  readonly placeUrl?: string;
};
```

- **id 동등성**: 두 Place는 `id`가 같으면 동일 (Entity)
- 카카오 API에서 `id`는 string

## Coordinates (좌표)

WGS84 좌표계의 위경도. Value Object (값 동등성).

```ts
class Coordinates {
  constructor(readonly latitude: Latitude, readonly longitude: Longitude) {
    // 범위 검증은 Latitude/Longitude branded type 생성 시 수행
  }
  equals(other: Coordinates): boolean {
    return this.latitude === other.latitude && this.longitude === other.longitude;
  }
}
```

- `Latitude`: branded `number`, 범위 [-90, 90]
- `Longitude`: branded `number`, 범위 [-180, 180]
- 카카오 API는 위경도를 string으로 반환 (`x`=lng, `y`=lat) → adapter에서 `Number()` 변환

## PlaceCategory (장소 카테고리)

카카오 Local API의 `category_group_code` 18종 union.

| 코드 | 의미 |
|------|------|
| `MT1` | 대형마트 |
| `CS2` | 편의점 |
| `PS3` | 어린이집/유치원 |
| `SC4` | 학교 |
| `AC5` | 학원 |
| `PK6` | 주차장 |
| `OL7` | 주유소/충전소 |
| `SW8` | 지하철역 |
| `BK9` | 은행 |
| `CT1` | 문화시설 |
| `AG2` | 중개업소 |
| `PO3` | 공공기관 |
| `AT4` | 관광명소 |
| `AD5` | 숙박 |
| `FD6` | 음식점 |
| `CE7` | 카페 |
| `HP8` | 병원 |
| `PM9` | 약국 |

```ts
export const PLACE_CATEGORY = {
  MART: 'MT1',
  CONVENIENCE: 'CS2',
  // ...
  CAFE: 'CE7',
} as const;

export type PlaceCategory = (typeof PLACE_CATEGORY)[keyof typeof PLACE_CATEGORY];
```

## PlaceSearchQuery (장소 검색 쿼리)

```ts
type PlaceSearchQuery = {
  readonly query: string;             // 1~50자
  readonly center?: Coordinates;
  readonly radius?: number;           // 0 ~ 20000 m
  readonly category?: PlaceCategory;
  readonly page?: number;             // 1 ~ 45
  readonly size?: number;             // 1 ~ 15
  readonly sort?: 'distance' | 'accuracy';
};
```

- `query`는 빈 문자열 / whitespace-only면 검색 안 함 (도메인 거부)
- `page × size ≤ 45` 제약 (카카오 API)

## PlaceSearchResult (검색 결과)

```ts
type PlaceSearchResult = {
  readonly items: readonly Place[];
  readonly meta: {
    readonly totalCount: number;
    readonly pageableCount: number;     // 최대 45
    readonly isEnd: boolean;
  };
};
```

## Domain Errors

| 에러 클래스 | 발생 조건 |
|------------|----------|
| `InvalidCoordinatesError` | 위경도가 범위를 벗어남 |
| `EmptyKeywordError` | 검색 키워드가 빈 문자열 또는 whitespace-only |
| `InvalidPageError` | page < 1 또는 page > 45 |
| `KakaoApiError` | 외부 API 호출 실패 (status, body 포함) |
| `KakaoQuotaExceededError` | 일일 quota 100,000건 초과 (HTTP 429) |
| `KakaoTimeoutError` | API 응답 timeout |

## 12살 비유

- **Place**: 지도 위 "점" 하나. 별도 ID 카드를 가진 사람처럼 식별됨.
- **Coordinates**: 그 점의 정확한 GPS 주소. ID가 없고 "동일 위경도면 같은 좌표"로 간주.
- **PlaceCategory**: 그 장소의 "직업" (음식점, 카페, 학교 등).
- **PlaceSearchQuery**: "강남역 근처 카페 5개"를 묻는 종이쪽지.
- **PlaceSearchResult**: 카카오가 종이쪽지 보고 답장으로 준 카드 묶음.
