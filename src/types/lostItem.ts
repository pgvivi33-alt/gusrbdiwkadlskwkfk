export type LostItemStatus = '보관중' | '반환 완료';

export interface LostItem {
  id: string;
  itemName: string;
  category: string;
  foundLocation: string;
  status: LostItemStatus;
  ownerId: string;
  createdAtMs: number;
  updatedAtMs: number;
}

// Synchronized verbatim with firebase-blueprint.json
export const LOST_ITEM_CONSTRAINTS = {
  itemName: { minLength: 1, maxLength: 120 },
  category: { minLength: 1, maxLength: 60 },
  foundLocation: { minLength: 1, maxLength: 120 },
} as const;
