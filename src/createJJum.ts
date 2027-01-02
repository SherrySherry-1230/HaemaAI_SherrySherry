// @editedBy SherrySherry 2027-01-02
// @editedBy SherrySherry 2026-11-30
// @editedBy SherrySherry 2026-10-10
import { randomUUID } from 'node:crypto';
import type { JJumEditEntry, JJumTimestamp } from './types/jjum.ts';
import { JJUM_V5_SCHEMA_VERSION, type JJumV5 } from './types/jjumV5.ts';
import { parseMemoryAccess } from './conversationAudience.ts';
import { pendingLayaTag } from './layaReview.ts';

export interface CreateJJumInput extends Pick<JJumV5,
  'ownerId' | 'jjumName' | 'hostChatbotId' | 'sourceService' | 'summary' | 'jjumPower' |
  'mentionSuitability' | 'aliases' | 'jjtags' | 'memoryAccess' | 'meta' | 'typeDetails'> {
  type: string | string[];
  tags?: string[];
  facts: { text: string; addedAt: number; source: 'conversation' | 'user_edit' | 'batch' }[];
  now?: JJumTimestamp;
  creation?: Pick<JJumEditEntry, 'action' | 'by' | 'field' | 'memo' | 'evidence' | 'introductionRevision'>;
}

function required(value: string): string {
  if (typeof value !== 'string' || !value.trim() || value.includes('\0')) throw new TypeError('Missing text');
  return value.trim();
}
function unique(values: string[]) {
  if (!Array.isArray(values)) throw new TypeError('Expected a list');
  return [...new Set(values.map(required))];
}

/** Construct a complete new record after assessment. Missing scores are never guessed here. */
export function createJJum(input: CreateJJumInput): JJumV5 {
  const now = input.now ?? Date.now();
  const type = unique(typeof input.type === 'string' ? [input.type] : input.type);
  const jjumName = required(input.jjumName);
  const aliases = unique(input.aliases ?? []).filter(alias => alias !== jjumName);
  const jjtags = unique(input.jjtags ?? input.tags ?? []);
  const memoryAccess = parseMemoryAccess(input.memoryAccess === undefined ? { scope: 'private' } : input.memoryAccess);
  if (!type.length || !memoryAccess || !Number.isSafeInteger(now) || now < 0 || now > 8640000000000000)
    throw new TypeError('Invalid record metadata');
  if (!Number.isFinite(input.jjumPower) || input.jjumPower < 1 ||
      !Number.isInteger(input.mentionSuitability) || Math.abs(input.mentionSuitability) > 13)
    throw new TypeError('Missing or invalid assessment');
  if (!Array.isArray(input.facts) || !input.facts.length) throw new TypeError('Missing facts');
  const facts = input.facts.map(({ text, addedAt, source }) => {
    if (!Number.isSafeInteger(addedAt) || addedAt < 0 || !['conversation', 'user_edit', 'batch'].includes(source))
      throw new TypeError('Invalid fact source or time');
    return { text: required(text), addedAt, source };
  });
  return {
    schemaVersion: JJUM_V5_SCHEMA_VERSION,
    jjumId: randomUUID(), jjumName, type, summary: required(input.summary), facts,
    ownerId: required(input.ownerId), hostChatbotId: required(input.hostChatbotId),
    sourceService: required(input.sourceService), memoryAccess,
    jjumPower: input.jjumPower, mentionSuitability: input.mentionSuitability,
    mentionCount: 1, firstSeen: now, lastMentioned: now, recallCount: 0, status: 'active',
    editHistory: [{ ...(structuredClone(input.creation) ?? { action: 'create', by: 'batch' }), date: now }],
    layaTag: pendingLayaTag(now, 'Waiting for the first review of this memory.'),
    ...(aliases.length && { aliases }), ...(jjtags.length && { jjtags }),
    ...(input.typeDetails && Object.keys(input.typeDetails).length && { typeDetails: structuredClone(input.typeDetails) }),
    ...(input.meta && Object.keys(input.meta).length && { meta: structuredClone(input.meta) }),
  };
}
