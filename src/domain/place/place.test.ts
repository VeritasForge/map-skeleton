import { describe, expect, it } from 'vitest';
import { Coordinates } from './coordinates';
import { InvalidPlaceFieldError } from './errors';
import { Place } from './place';
import { PLACE_CATEGORY } from './place-category';

const seoulCityHall = Coordinates.of(37.5665, 126.978);

describe('Place', () => {
  // ─────────── [Happy] ───────────
  it('[Happy] id, name, address, coordinates로 Place를 생성한다', () => {
    const p = Place.create({
      id: '12345',
      name: '서울시청',
      address: '서울특별시 중구 세종대로 110',
      coordinates: seoulCityHall,
    });
    expect(p.id).toBe('12345');
    expect(p.name).toBe('서울시청');
    expect(p.coordinates.latitude).toBe(37.5665);
  });

  it('[Happy] 같은 id면 equals=true (Entity 동등성)', () => {
    const a = Place.create({ id: '1', name: 'A', address: 'addr', coordinates: seoulCityHall });
    const b = Place.create({ id: '1', name: 'B', address: 'other', coordinates: seoulCityHall });
    expect(a.equals(b)).toBe(true);
  });

  it('[Happy] category 지정 시 보관된다', () => {
    const p = Place.create({
      id: '1',
      name: '스타벅스',
      address: 'addr',
      coordinates: seoulCityHall,
      category: PLACE_CATEGORY.CAFE,
    });
    expect(p.category).toBe('CE7');
  });

  // ─────────── [Boundary] ───────────
  it('[Boundary] category 미지정 시 undefined', () => {
    const p = Place.create({ id: '1', name: 'A', address: 'addr', coordinates: seoulCityHall });
    expect(p.category).toBeUndefined();
  });

  it('[Boundary] phone, distanceMeters, placeUrl optional 인자가 보관된다', () => {
    const p = Place.create({
      id: '1',
      name: 'A',
      address: 'addr',
      coordinates: seoulCityHall,
      phone: '02-1234-5678',
      distanceMeters: 1234,
      placeUrl: 'https://place.map.kakao.com/1',
    });
    expect(p.phone).toBe('02-1234-5678');
    expect(p.distanceMeters).toBe(1234);
    expect(p.placeUrl).toBe('https://place.map.kakao.com/1');
  });

  it('[Boundary] 다른 id면 equals=false (이름이 같아도)', () => {
    const a = Place.create({ id: '1', name: 'same', address: 'a', coordinates: seoulCityHall });
    const b = Place.create({ id: '2', name: 'same', address: 'a', coordinates: seoulCityHall });
    expect(a.equals(b)).toBe(false);
  });

  // ─────────── [Error] ───────────
  it('[Error] id가 빈 문자열이면 InvalidPlaceFieldError', () => {
    expect(() =>
      Place.create({ id: '', name: 'A', address: 'addr', coordinates: seoulCityHall }),
    ).toThrow(InvalidPlaceFieldError);
  });

  it('[Error] name이 빈 문자열이면 InvalidPlaceFieldError', () => {
    expect(() =>
      Place.create({ id: '1', name: '', address: 'addr', coordinates: seoulCityHall }),
    ).toThrow(InvalidPlaceFieldError);
  });
});
