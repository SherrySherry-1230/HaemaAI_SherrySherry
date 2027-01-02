// @editedBy SherrySherry 2027-01-02
import type { JJumV5 } from '../types/jjumV5.ts';
import type { JJum, JJumId, JJumStatus, LayaTag } from '../types/jjum.ts';

export type JJumSortKey = 'mentionCount' | 'lastMentioned' | 'firstSeen' | 'recallCount';

export interface JJumQuery {
  status?: JJumStatus | JJumStatus[];
  type?: string;
  tag?: string;
  pinned?: boolean;
  sortBy?: JJumSortKey;
  direction?: 'asc' | 'desc';
  limit?: number;
}

export type StoredJJum = JJum | JJumV5;
export interface StorageAdapter {
  readonly coordinationScope?: object;

  withOwnerLock?<T>(ownerId: string, run: () => Promise<T>): Promise<T>;

  compareAndSetLayaTag?(
    ownerId: string,
    jjumId: JJumId,
    expectedSnapshot: string,
    expectedTag: LayaTag,
    newTag: LayaTag,
  ): Promise<boolean>;

  getJJum(ownerId: string, jjumId: JJumId): Promise<StoredJJum | null>;

  putJJum(ownerId: string, jjum: StoredJJum): Promise<void>;

  putJJums(ownerId: string, jjums: StoredJJum[]): Promise<void>;

  patchJJum(ownerId: string, jjumId: JJumId, partial: Partial<StoredJJum>): Promise<void>;

  deleteJJum(ownerId: string, jjumId: JJumId): Promise<void>;

  listJJums(ownerId: string, query?: JJumQuery): Promise<StoredJJum[]>;

  findByName(ownerId: string, name: string): Promise<StoredJJum[]>;

  countJJums(ownerId: string, status?: JJumStatus): Promise<number>;
}
