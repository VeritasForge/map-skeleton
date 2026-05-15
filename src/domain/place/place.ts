import type { Coordinates } from './coordinates';
import { InvalidPlaceFieldError } from './errors';
import type { PlaceCategory } from './place-category';

export type PlaceCreateInput = {
  readonly id: string;
  readonly name: string;
  readonly address: string;
  readonly coordinates: Coordinates;
  readonly category?: PlaceCategory;
  readonly phone?: string;
  readonly distanceMeters?: number;
  readonly placeUrl?: string;
};

export class Place {
  private constructor(
    readonly id: string,
    readonly name: string,
    readonly address: string,
    readonly coordinates: Coordinates,
    readonly category?: PlaceCategory,
    readonly phone?: string,
    readonly distanceMeters?: number,
    readonly placeUrl?: string,
  ) {}

  static create(input: PlaceCreateInput): Place {
    if (input.id.length === 0) {
      throw new InvalidPlaceFieldError('id', 'must be non-empty');
    }
    if (input.name.length === 0) {
      throw new InvalidPlaceFieldError('name', 'must be non-empty');
    }
    return new Place(
      input.id,
      input.name,
      input.address,
      input.coordinates,
      input.category,
      input.phone,
      input.distanceMeters,
      input.placeUrl,
    );
  }

  equals(other: Place): boolean {
    return this.id === other.id;
  }

  /** RSC → Client 직렬화용 평탄 DTO 변환 */
  toDto(): PlaceDto {
    return {
      id: this.id,
      name: this.name,
      address: this.address,
      lat: this.coordinates.latitude,
      lng: this.coordinates.longitude,
      ...(this.category !== undefined ? { category: this.category } : {}),
      ...(this.phone !== undefined ? { phone: this.phone } : {}),
      ...(this.distanceMeters !== undefined ? { distanceMeters: this.distanceMeters } : {}),
      ...(this.placeUrl !== undefined ? { placeUrl: this.placeUrl } : {}),
    };
  }
}

export type PlaceDto = {
  readonly id: string;
  readonly name: string;
  readonly address: string;
  readonly lat: number;
  readonly lng: number;
  readonly category?: PlaceCategory;
  readonly phone?: string;
  readonly distanceMeters?: number;
  readonly placeUrl?: string;
};
