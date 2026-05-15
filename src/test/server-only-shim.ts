/**
 * Vitest 환경(jsdom)에서 `import 'server-only'`가 throw하므로
 * 빈 모듈로 대체. 프로덕션 빌드와 무관 (vitest 전용 alias).
 *
 * 설정 위치: vitest.config.ts > resolve.alias
 */
export {};
