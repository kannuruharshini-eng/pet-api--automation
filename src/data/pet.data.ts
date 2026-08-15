import { Pet } from '../types/pet.types';

/**
 * Generates a collision-free numeric id within Petstore's accepted int64 range.
 * Combines timestamp + random suffix so parallel/local test runs don't clash
 * with each other or with other consumers of the shared public sandbox.
 */
export function uniquePetId(): number {
  return Number(`${Date.now()}${Math.floor(Math.random() * 1000)}`.slice(0, 15));
}

export function fullValidPet(overrides: Partial<Pet> = {}): Pet {
  return {
    id: uniquePetId(),
    category: { id: 1, name: 'Dogs' },
    name: `Rex-${Date.now()}`,
    photoUrls: ['https://example.com/photos/rex-1.jpg'],
    tags: [{ id: 1, name: 'friendly' }],
    status: 'available',
    ...overrides,
  };
}

/** Only the two fields the schema marks as required */
export function minimalValidPet(overrides: Partial<Pet> = {}): Pet {
  return {
    name: `Milo-${Date.now()}`,
    photoUrls: ['https://example.com/photos/milo-1.jpg'],
    ...overrides,
  };
}

export function petWithEmptyPhotoUrls(): Pet {
  return {
    id: uniquePetId(),
    name: `NoPhotos-${Date.now()}`,
    photoUrls: [],
    status: 'available',
  };
}

export function petWithMultipleTagsAndPhotos(): Pet {
  return {
    id: uniquePetId(),
    name: `MultiTag-${Date.now()}`,
    photoUrls: [
      'https://example.com/photos/1.jpg',
      'https://example.com/photos/2.jpg',
      'https://example.com/photos/3.jpg',
    ],
    tags: [
      { id: 1, name: 'friendly' },
      { id: 2, name: 'trained' },
      { id: 3, name: 'vaccinated' },
    ],
    status: 'pending',
  };
}

export function petWithUnicodeAndSpecialChars(): Pet {
  return {
    id: uniquePetId(),
    name: `фидо-🐕-<script>alert(1)</script>-日本語-O'Neil`,
    photoUrls: ['https://example.com/photos/unicode.jpg'],
    status: 'available',
  };
}

export function petWithVeryLongName(): Pet {
  return {
    id: uniquePetId(),
    name: 'A'.repeat(5000),
    photoUrls: ['https://example.com/photos/long.jpg'],
    status: 'available',
  };
}

/** Largest safely-representable id Petstore's int64 field will realistically accept */
export function petWithMaxSafeId(): Pet {
  return {
    id: Number.MAX_SAFE_INTEGER,
    name: `MaxId-${Date.now()}`,
    photoUrls: ['https://example.com/photos/maxid.jpg'],
    status: 'available',
  };
}

export function petWithNegativeId(): Pet {
  return {
    id: -1 * uniquePetId(),
    name: `NegativeId-${Date.now()}`,
    photoUrls: ['https://example.com/photos/negid.jpg'],
    status: 'available',
  };
}

export function petWithZeroId(): Pet {
  return {
    id: 0,
    name: `ZeroId-${Date.now()}`,
    photoUrls: ['https://example.com/photos/zeroid.jpg'],
    status: 'available',
  };
}
