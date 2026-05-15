/**
 * Vitest setup — 도메인/서버 테스트는 node 환경(default)이므로 jest-dom matcher 미로드.
 * 컴포넌트 테스트 도입 시 파일 상단에 `// @vitest-environment jsdom`을 명시하고
 * 해당 파일에서 `import '@testing-library/jest-dom/vitest'` 직접 import.
 */
export {};
