/**
 * 카카오 Local API의 category_group_code 18종.
 * 출처: docs/domain/glossary.md
 */
export const PLACE_CATEGORY = {
  MART: 'MT1',
  CONVENIENCE: 'CS2',
  KINDERGARTEN: 'PS3',
  SCHOOL: 'SC4',
  ACADEMY: 'AC5',
  PARKING: 'PK6',
  GAS_STATION: 'OL7',
  SUBWAY: 'SW8',
  BANK: 'BK9',
  CULTURE: 'CT1',
  REAL_ESTATE: 'AG2',
  PUBLIC_OFFICE: 'PO3',
  ATTRACTION: 'AT4',
  ACCOMMODATION: 'AD5',
  RESTAURANT: 'FD6',
  CAFE: 'CE7',
  HOSPITAL: 'HP8',
  PHARMACY: 'PM9',
} as const;

export type PlaceCategory = (typeof PLACE_CATEGORY)[keyof typeof PLACE_CATEGORY];
