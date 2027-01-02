// @editedBy SherrySherry 2027-01-02
/** Public fields of a schema v4 쩜. Timestamps use Unix milliseconds. */
export type JJumId = string;

export type JJumTimestamp = number;

export type FactSource = 'conversation' | 'user_edit' | 'batch' | 'introduction';

export type EditActor = 'user' | 'ai' | 'batch';

export type LayaVerdict = '정상' | '이상함' | '정보 부족';

interface LayaTagBase {
  reason: string;
  timestamp: string;
  [key: string]: unknown;
}

export type LayaTag = (LayaTagBase & { state: 'reviewed'; verdict: LayaVerdict })
  | (LayaTagBase & { state: 'pending' | 'failed'; verdict?: never });

export type JJumStatus = 'active' | 'resting' | 'archived' | 'merged';

export interface JJumFact {
  text: string;
  addedAt: JJumTimestamp;
  source: FactSource;
}

export interface JJumEvent {
  date: JJumTimestamp;
  summary: string;
  refJJumIds: JJumId[];
}

export interface Seon {
  targetId: JJumId;
  weight: number;
  label?: string;
  lastActivated: JJumTimestamp;
}

export interface JJumEditEntry {
  date: JJumTimestamp;
  action: string;
  field?: string;
  by: EditActor;
  memo?: string;
  evidence?: { conversationId: string; utteranceIds: string[] };
  introductionRevision?: number;
  reviewRequested?: boolean;
  [key: string]: unknown;
}

export function isCreationEdit(entry: Pick<JJumEditEntry, 'action'>): boolean {
  return ['create', 'conversation_create', 'user_introduction_created', 'introduction_create'].includes(entry.action);
}

export interface ResponseFeedback {
  timestamp: JJumTimestamp;
  result: string;
  cues: string[];
  responseId?: string;
}

export type MentionKind = 'initiated' | 'prompted' | 'host';

export interface JJumMentionRelationTarget {
  jjumId: JJumId;
  creation?: { names: string[]; utteranceIds: string[] };
  [key: string]: unknown;
}

export interface JJumMention {
  conversationId: string;
  utteranceId: string;
  role: 'user' | 'assistant';
  kind: MentionKind;
  occurredAt?: JJumTimestamp;
  receivedAt: JJumTimestamp;
  recordedAt: JJumTimestamp;
  fingerprint: string;
  counted: boolean;
  relationTargets?: JJumMentionRelationTarget[];
  [key: string]: unknown;
}

export interface JJumMentionChunk {
  sequence: number;
  entries: JJumMention[];
  [key: string]: unknown;
}

export { JJUM_V5_SCHEMA_VERSION as SCHEMA_VERSION } from './jjumV5.ts';

export interface JJum {
  memoryAccess?: import('./jjumV5.ts').JJumMemoryAccess;
  jjumId: JJumId;
  jjumName: string;
  aliases: string[];
  type: string;
  jjtags: string[];
  tags?: string[];

  summary: string;
  facts: JJumFact[];
  events: JJumEvent[];
  context?: Record<string, unknown>;

  seons: Seon[];

  mentionCount: number;
  mentionHistory?: JJumMention[];
  mentionHistoryChunks?: JJumMentionChunk[];
  firstSeen: JJumTimestamp;
  lastMentioned: JJumTimestamp;
  recallCount: number;
  lastRecalled?: JJumTimestamp;

  pinned: boolean;
  status: JJumStatus;
  mergedFrom: JJumId[];
  mergedInto?: JJumId;
  editHistory: JJumEditEntry[];
  layaTag?: LayaTag;
  responseFeedback: ResponseFeedback[];

  meta: Record<string, unknown>;

  ownerId: string;
  sourceService: string;
  schemaVersion: number;
}
