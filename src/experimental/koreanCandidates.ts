// @editedBy SherrySherry 2026-12-03
/** Optional search hints. Matches never establish identity or authorize a write. */
export interface CandidateRecord {
  jjumId: string;
  jjumName: string;
  aliases?: readonly string[];
  jjtags?: readonly string[];
}

export interface CandidateLabelMatch {
  matchedBy: 'name' | 'tag';
  label: string;
  kind: 'literal' | 'spacing' | 'prefix';
  /** Offsets in the normalized search copy, never evidence offsets in the original. */
  start: number;
  end: number;
}

export interface CandidateMatch extends CandidateLabelMatch {
  jjumId: string;
  /** All distinct matched labels; callers retain their existing scoring rules. */
  matches: CandidateLabelMatch[];
}

// Shared by the SDK and the read-only web preview.
export { findKoreanCandidates } from '../../web-console/haema-conversation-session.js';
