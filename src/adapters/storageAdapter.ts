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

  getJJum(ownerId: string, jjumId: JJumId): Promise<JJum | null>;

  putJJum(ownerId: string, jjum: JJum): Promise<void>;

  putJJums(ownerId: string, jjums: JJum[]): Promise<void>;

  patchJJum(ownerId: string, jjumId: JJumId, partial: Partial<JJum>): Promise<void>;

  deleteJJum(ownerId: string, jjumId: JJumId): Promise<void>;

  listJJums(ownerId: string, query?: JJumQuery): Promise<JJum[]>;

  findByName(ownerId: string, name: string): Promise<JJum[]>;

  countJJums(ownerId: string, status?: JJumStatus): Promise<number>;
}
