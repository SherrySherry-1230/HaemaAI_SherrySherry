import type { JJumEditEntry, JJumFact, JJumStatus, LayaTag, ResponseFeedback } from './jjum.ts';

export type JSONValue = string | number | boolean | null | JSONValue[] | { [key: string]: JSONValue };
export type JSONObject = { [key: string]: JSONValue };
export const JJUM_V5_SCHEMA_VERSION = 5 as const;

export type JJumMemoryAccess = { scope: 'private' | 'public'; hostIds?: never }
  | { scope: 'restricted'; hostIds: string[] };

export type JJumVisibility = JJumMemoryAccess;

export interface HostKnowledgeEvidence {
  hostChatbotId: string;
  evidenceIds: string[];
  learnedAt: number;
}

/** Public fields of a schema v5 쩜. */
export interface JJumV5 {
  schemaVersion: 5;
  jjumId: string;
  jjumName: string;
  type: string[];
  summary: string;
  ownerId: string;
  hostChatbotId: string;
  sourceService: string;
  jjumPower: number;
  mentionSuitability: number;
  mentionCount: number;
  firstSeen: number;
  lastMentioned: number;
  recallCount: number;
  status: JJumStatus;
  layaTag: LayaTag;
  memoryAccess: JJumMemoryAccess;
  sensitivity?: string;
  hostKnowledge?: HostKnowledgeEvidence[];
  typeDetails?: JSONObject;
  aliases?: string[];
  jjtags?: string[];
  facts?: JJumFact[];
  events?: { date: number; summary: string; refJJumIds?: string[] }[];
  context?: JSONObject;
  lastRecalled?: number;
  pinned?: boolean;
  mergedFrom?: string[];
  mergedInto?: string;
  editHistory?: JJumEditEntry[];
  responseFeedback?: ResponseFeedback[];
  meta?: JSONObject;
}
