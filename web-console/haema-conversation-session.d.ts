// @editedBy SherrySherry 2026-12-14
import type { CandidateMatch, CandidateRecord } from '../src/experimental/koreanCandidates.ts';
import type { JJum } from '../src/types/jjum.ts';
import type { JJumV5 } from '../src/types/jjumV5.ts';

type Row = JJum | JJumV5;
interface Scope { ownerId: string; hostId: string }
interface SearchOptions { phase?: 'typing' | 'submitted' }
interface Proposal {
  schemaVersion: 4 | 5;
  targetId?: string;
  evidenceConfirmed: boolean;
  optional?: boolean;
  requested?: boolean;
}
export function findKoreanCandidates(text: string, records: readonly CandidateRecord[], options?: SearchOptions): CandidateMatch[];
export function conversationRows<T extends Row>(rows: readonly T[], ownerId: string, hostId: string): T[];
export function conversationStage(count: number): { canSuggest: boolean; preferUpdates: boolean };
export function conversationHints(text: string, rows: readonly Row[], scope: Scope, options?: SearchOptions & { enabled?: boolean }): CandidateMatch[];
export function planMemoryActions(rows: readonly Row[], scope: Scope, proposals: readonly Proposal[],
  options?: { v5Available?: boolean }): ('create' | 'update' | 'defer' | 'skip')[];
