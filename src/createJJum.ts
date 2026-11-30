// @editedBy SherrySherry 2026-11-30
// @editedBy SherrySherry 2026-10-10
/** 쩜(JJum) 생성 헬퍼 — 스키마 v4 기본값을 채워 새 쩜을 만든다. */

import { randomUUID } from 'node:crypto';
import type { JJum, JJumFact, JJumEvent, Seon, JJumEditEntry, JJumTimestamp } from './types/jjum.ts';
import { SCHEMA_VERSION } from './types/jjum.ts';
import { pendingLayaTag } from './layaReview.ts';

export interface CreateJJumInput {
  ownerId: string;
  jjumName: string;
  type?: string;
  aliases?: string[];
  jjtags?: string[];
  tags?: string[];
  summary?: string;
  sourceService?: string;
  memoryAccess?: JJum['memoryAccess'];
  /** 서비스별 자유 확장 — Haema는 내용을 해석하지 않는다 */
  meta?: Record<string, unknown>;
  now?: JJumTimestamp;
  /** The initiating caller knows the actor and provenance. SDK-created records default to batch. */
  creation?: Pick<JJumEditEntry, 'action' | 'by' | 'field' | 'memo' | 'evidence' | 'introductionRevision'>;
}

export function createJJum(input: CreateJJumInput): JJum {
  const now = input.now ?? Date.now();
  return {
    jjumId: randomUUID(),
    jjumName: input.jjumName.trim(),
    aliases: input.aliases ?? [],
    type: input.type ?? 'unknown',
    jjtags: input.jjtags ?? input.tags ?? [],
    tags: input.tags,
    summary: input.summary ?? '',
    facts: [] as JJumFact[],
    events: [] as JJumEvent[],
    responseFeedback: [],
    seons: [] as Seon[],
    mentionCount: 1,
    firstSeen: now,
    lastMentioned: now,
    recallCount: 0,
    pinned: false,
    status: 'active',
    mergedFrom: [] as string[],
    editHistory: [{ ...(input.creation ?? { action: 'create', by: 'batch' }), date: now }],
    layaTag: pendingLayaTag(now, 'Waiting for the first review of this memory.'),
    meta: input.meta ?? {},
    memoryAccess: structuredClone(input.memoryAccess ?? { scope: 'public' }),
    ownerId: input.ownerId,
    sourceService: input.sourceService ?? 'unknown',
    schemaVersion: SCHEMA_VERSION,
  };
}
