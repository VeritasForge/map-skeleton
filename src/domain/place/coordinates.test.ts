import { describe, expect, it } from 'vitest';
import { Coordinates, InvalidCoordinatesError } from './coordinates';

describe('Coordinates', () => {
  // ─────────── [Happy] ───────────
  it('[Happy] 정상 위경도(서울시청, 37.5665, 126.9780)로 생성된다', () => {
    const c = Coordinates.of(37.5665, 126.978);
    expect(c.latitude).toBe(37.5665);
    expect(c.longitude).toBe(126.978);
  });

  it('[Happy] 같은 위경도 두 Coordinates는 equals=true', () => {
    const a = Coordinates.of(37.5665, 126.978);
    const b = Coordinates.of(37.5665, 126.978);
    expect(a.equals(b)).toBe(true);
  });

  it('[Happy] 다른 위경도 두 Coordinates는 equals=false', () => {
    const a = Coordinates.of(37.5665, 126.978);
    const b = Coordinates.of(35.0, 128.0);
    expect(a.equals(b)).toBe(false);
  });

  // ─────────── [Boundary] ───────────
  it('[Boundary] 위도 경계값 -90과 90은 허용된다', () => {
    expect(() => Coordinates.of(-90, 0)).not.toThrow();
    expect(() => Coordinates.of(90, 0)).not.toThrow();
  });

  it('[Boundary] 경도 경계값 -180과 180은 허용된다', () => {
    expect(() => Coordinates.of(0, -180)).not.toThrow();
    expect(() => Coordinates.of(0, 180)).not.toThrow();
  });

  it('[Boundary] 적도/본초 자오선 (0, 0)도 허용된다', () => {
    const c = Coordinates.of(0, 0);
    expect(c.latitude).toBe(0);
    expect(c.longitude).toBe(0);
  });

  // ─────────── [Error] ───────────
  it('[Error] 위도가 -90 미만이면 InvalidCoordinatesError', () => {
    expect(() => Coordinates.of(-90.0001, 0)).toThrow(InvalidCoordinatesError);
  });

  it('[Error] 위도가 90 초과면 InvalidCoordinatesError', () => {
    expect(() => Coordinates.of(90.0001, 0)).toThrow(InvalidCoordinatesError);
  });

  it('[Error] 경도가 -180 미만이면 InvalidCoordinatesError', () => {
    expect(() => Coordinates.of(0, -180.0001)).toThrow(InvalidCoordinatesError);
  });

  it('[Error] 경도가 180 초과면 InvalidCoordinatesError', () => {
    expect(() => Coordinates.of(0, 180.0001)).toThrow(InvalidCoordinatesError);
  });

  it('[Error] NaN 입력은 InvalidCoordinatesError', () => {
    expect(() => Coordinates.of(Number.NaN, 0)).toThrow(InvalidCoordinatesError);
    expect(() => Coordinates.of(0, Number.NaN)).toThrow(InvalidCoordinatesError);
  });
});
