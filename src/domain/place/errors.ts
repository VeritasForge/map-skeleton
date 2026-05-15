export class EmptyKeywordError extends Error {
  constructor() {
    super('keyword must be a non-empty string');
    this.name = 'EmptyKeywordError';
  }
}

export class InvalidPageError extends Error {
  constructor(page: number) {
    super(`page must be in [1, 45], got ${page}`);
    this.name = 'InvalidPageError';
  }
}

export class KakaoApiError extends Error {
  constructor(
    readonly status: number,
    readonly body: string,
  ) {
    super(`Kakao API error ${status}: ${body}`);
    this.name = 'KakaoApiError';
  }
}

export class KakaoQuotaExceededError extends KakaoApiError {
  constructor(body: string) {
    super(429, body);
    this.name = 'KakaoQuotaExceededError';
  }
}

export class KakaoTimeoutError extends Error {
  constructor() {
    super('Kakao API request timed out');
    this.name = 'KakaoTimeoutError';
  }
}

export class InvalidPlaceFieldError extends Error {
  constructor(field: string, reason: string) {
    super(`Invalid Place.${field}: ${reason}`);
    this.name = 'InvalidPlaceFieldError';
  }
}
