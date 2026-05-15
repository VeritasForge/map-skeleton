/**
 * 카카오 Local API "키워드로 장소 검색" 응답 스키마.
 * 출처: https://developers.kakao.com/docs/latest/ko/local/dev-guide
 */
export type KakaoDocument = {
  readonly id: string;
  readonly place_name: string;
  readonly category_name: string;
  readonly category_group_code: string;
  readonly category_group_name: string;
  readonly phone: string;
  readonly address_name: string;
  readonly road_address_name: string;
  readonly x: string; // longitude as string
  readonly y: string; // latitude as string
  readonly place_url: string;
  readonly distance: string; // "1234" (meters), or ""
};

export type KakaoMeta = {
  readonly total_count: number;
  readonly pageable_count: number;
  readonly is_end: boolean;
  readonly same_name: {
    readonly region: readonly string[];
    readonly keyword: string;
    readonly selected_region: string;
  };
};

export type KakaoKeywordSearchResponse = {
  readonly documents: readonly KakaoDocument[];
  readonly meta: KakaoMeta;
};
