# ADR 0006: AGENTS.md SSOT + Symlinks for AI Agent Rules

- **Status**: Accepted
- **Date**: 2026-05-15

## Context

AI 코딩 에이전트(Claude Code, Cursor, GitHub Copilot, Codex 등)를 위한 룰 파일을 어떻게 조직할지 결정해야 한다. 후보:
- `CLAUDE.md`, `AGENTS.md`, `.cursorrules`, `.github/copilot-instructions.md`, `.windsurfrules`, `README.md`, `docs/`

핵심 문제: 같은 내용을 여러 파일에 복붙하면 drift 발생 → SSOT(Single Source of Truth) 유지 전략 필요.

## Decision

**AGENTS.md를 SSOT로 두고, 다른 도구의 룰 파일은 심링크로 동일 내용 공유**

### 파일 구조
```
/AGENTS.md                                    # SSOT (150-300줄 목표)
/CLAUDE.md → AGENTS.md                        # symlink
/.github/copilot-instructions.md → ../AGENTS.md  # symlink
/docs/architecture/*.md                       # 상세 룰 (AGENTS.md가 @docs/... 로 참조)
/docs/conventions/*.md                        # 상세 룰
/docs/domain/*.md                             # 도메인 글로서리
/docs/adr/NNNN-*.md                           # Architecture Decision Records (Nygard 양식)
/README.md                                    # 사람용 (사용자 onboarding)
/CLAUDE.local.md                              # 개인 노트 (gitignore)
```

### 콘텐츠 분할 매트릭스

| 항목 | AGENTS.md | docs/* | README |
|------|:---------:|:------:|:------:|
| 프로젝트 개요/스택 | ✅ 짧게 | △ docs/architecture/overview | ✅ 사람용 |
| 아키텍처 결정 | △ 요약 + 링크 | ✅ `docs/architecture/`, `docs/adr/` | ✗ |
| 코딩 컨벤션 | △ 핵심 5-10줄 + 링크 | ✅ `docs/conventions/` | ✗ |
| TDD 원칙 / 3 카테고리 | △ 핵심 표 + 링크 | ✅ `docs/conventions/testing.md` | ✗ |
| 도메인 모델/룰 | ✗ | ✅ `docs/domain/` | ✗ |
| AI 에이전트 행동 지침 | ✅ 가장 핵심 | ✗ | ✗ |
| 빌드/실행 명령 | ✅ Anthropic이 "가장 가치" 강조 | ✗ | △ 간단히 |

### SSOT 유지 전략 (3단계)

1. **심링크 (Primary)**: `ln -sfn AGENTS.md CLAUDE.md` — 가장 단단함. Next.js 공식 레포 패턴.
2. **짧은 포인터 (Fallback)**: Windows에서 심링크 못 쓰면 `See @AGENTS.md` 한 줄.
3. **docs 분할 + @import**: AGENTS.md는 짧게, 상세는 `docs/`에 두고 `@docs/path.md`로 참조.

### 글로벌 vs 프로젝트 룰 충돌 정책

우선순위 (낮음 → 높음):
1. `~/.claude/CLAUDE.md` (글로벌 응답 가이드라인)
2. `AGENTS.md` (프로젝트 SSOT)
3. `CLAUDE.local.md` (개인 노트, gitignore)
4. 명시적 사용자 프롬프트

**역할 분리 원칙**: 글로벌은 응답 스타일/메타 행동만, AGENTS.md는 프로젝트 코드 룰만. 겹치지 않게 설계하여 충돌 자체 예방.

## Consequences

### 긍정적
- drift 자동 방지 (심링크)
- 토큰 비용 최소화 (AGENTS.md는 짧게, 상세는 on-demand)
- 다중 에이전트 호환 (Claude, Cursor, Copilot, Codex)

### 부정적
- Windows 개발자는 `core.symlinks=true` 설정 필요
- AGENTS.md 길이가 300줄 초과하면 분할 필요

## 권장 길이

| 파일 | 권장 길이 |
|------|----------|
| AGENTS.md | 150-300줄 (Codex 32 KiB 한도) |
| CLAUDE.md (단독 시) | <60줄 권장, 최대 300줄 |
| docs/*.md | 파일당 300줄 이내 |
| ADR | 파일당 100줄 이내 |

## References

- [agents.md — 공식 표준](https://agents.md/)
- [OpenAI Codex — AGENTS.md guide](https://developers.openai.com/codex/guides/agents-md)
- [Anthropic — Claude Code Best Practices](https://code.claude.com/docs/en/best-practices)
- [vercel/next.js — AGENTS.md SSOT 패턴](https://github.com/vercel/next.js/blob/canary/AGENTS.md)
- [GitHub Changelog — Copilot supports AGENTS.md](https://github.blog/changelog/2025-08-28-copilot-coding-agent-now-supports-agents-md-custom-instructions/)
- [adr.github.io](https://adr.github.io/)
