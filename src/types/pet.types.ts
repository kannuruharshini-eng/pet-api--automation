export interface Category {
  id?: number;
  name?: string;
}

export interface Tag {
  id?: number;
  name?: string;
}

export type PetStatus = 'available' | 'pending' | 'sold';

export interface Pet {
  id?: number;
  category?: Category;
  name: string;
  photoUrls: string[];
  tags?: Tag[];
  status?: PetStatus;
}

// Loosened variant used to deliberately construct invalid / malformed payloads
// for negative testing (wrong types, missing required fields, etc.)
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type InvalidPetPayload = Record<string, any>;

export interface ApiResponseModel {
  code?: number;
  type?: string;
  message?: string;
}
