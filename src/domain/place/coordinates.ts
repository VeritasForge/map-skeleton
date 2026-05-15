export class InvalidCoordinatesError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidCoordinatesError';
  }
}

export class Coordinates {
  private constructor(
    readonly latitude: number,
    readonly longitude: number,
  ) {}

  static of(latitude: number, longitude: number): Coordinates {
    if (!Number.isFinite(latitude)) {
      throw new InvalidCoordinatesError(`latitude must be a finite number, got ${latitude}`);
    }
    if (!Number.isFinite(longitude)) {
      throw new InvalidCoordinatesError(`longitude must be a finite number, got ${longitude}`);
    }
    if (latitude < -90 || latitude > 90) {
      throw new InvalidCoordinatesError(`latitude out of range [-90, 90]: ${latitude}`);
    }
    if (longitude < -180 || longitude > 180) {
      throw new InvalidCoordinatesError(`longitude out of range [-180, 180]: ${longitude}`);
    }
    return new Coordinates(latitude, longitude);
  }

  equals(other: Coordinates): boolean {
    return this.latitude === other.latitude && this.longitude === other.longitude;
  }
}
