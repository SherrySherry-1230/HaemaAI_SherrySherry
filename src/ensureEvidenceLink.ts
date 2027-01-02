// @editedBy SherrySherry 2027-01-02
// @editedBy SherrySherry 2026-12-14
import { randomUUID } from 'node:crypto';
import type { JJumV5 } from './types/jjumV5.ts';
import type { StorageAdapter, StoredJJum } from './adapters/storageAdapter.ts';
import type { JJum, Seon } from './types/jjum.ts';
import { conversationRows } from '../web-console/haema-conversation-session.js';

/** The adapter must serialize owner writes and commit putJJums as one transaction.
 * Never emulate this contract with sequential putJJum calls. */
export type RelationStorage = Required<Pick<StorageAdapter, 'getJJum' | 'withOwnerLock' | 'putJJums'>>;

export interface EvidenceLink {
  ownerId: string;
  hostId: string;
  sourceId: string;
  targetId: string;
  conversationId: string;
  utteranceId: string;
  label: string;
  weight: number;
  at: number;
}

const valid = (value: string) => typeof value === 'string' && value.trim() === value
  && value.length > 0 && value.length <= 512;

function hasEvidence(jjum: StoredJJum, link: EvidenceLink) {
  const edits = jjum.editHistory?.some(entry => entry.field !== 'seons'
    && entry.evidence?.conversationId === link.conversationId
    && entry.evidence.utteranceIds.includes(link.utteranceId));
  if (edits || isFive(jjum)) return !!edits;
  const matches = (entry: { conversationId: string; utteranceId: string }) =>
    entry.conversationId === link.conversationId && entry.utteranceId === link.utteranceId;
  return jjum.mentionHistory?.some(matches)
    || jjum.mentionHistoryChunks?.some(chunk => chunk.entries.some(matches))
    || false;
}

function addDirection(row: JJum, targetId: string, link: EvidenceLink): JJum | null {
  const existing = row.seons.filter(edge => edge.targetId === targetId && edge.label === link.label);
  if (existing.length > 1) throw new Error('Ambiguous stored relation');
  if (existing.length) return null;
  const edge: Seon = { targetId, label: link.label, weight: link.weight, lastActivated: link.at };
  return { ...row, seons: [...row.seons, edge], editHistory: [...row.editHistory, {
    date: link.at, by: 'ai', action: 'link', field: 'seons',
    evidence: { conversationId: link.conversationId, utteranceIds: [link.utteranceId] },
  }] };
}

function isFive(row: StoredJJum): row is JJumV5 {
  return row.schemaVersion === 5 && Array.isArray(row.type);
}

function linkFive(left: JJumV5, right: JJumV5, request: EvidenceLink): JJumV5[] {
  const find = (row: JJumV5, other: JJumV5) => {
    const matches = row.seons?.general?.filter(e => e.targetId === other.jjumId && e.label === request.label) ?? [];
    if (matches.length > 1) throw new Error('Ambiguous stored relation');
    return matches[0];
  };
  const a = find(left, right), b = find(right, left);
  if (a && b) {
    if (a.seonId !== b.seonId) throw new Error('Inconsistent stored relation');
    return [];
  }
  const shared = a ?? b ?? {
    seonId: randomUUID(), label: request.label, weight: request.weight, lastActivated: request.at,
    history: [{ evidenceId: randomUUID(), conversationId: request.conversationId,
      utteranceId: request.utteranceId, hostChatbotId: request.hostId, timestamp: request.at, delta: request.weight }]
  };
  const connect = (row: JJumV5, other: JJumV5): JJumV5 => {
    if (Object.values(row.seons ?? {}).some(group => group.some(edge => edge.seonId === shared.seonId)))
      throw new Error('Conflicting stored relation');
    return { ...row, seons: { ...row.seons, general: [...(row.seons?.general ?? []),
      { ...structuredClone(shared), targetId: other.jjumId }] }, editHistory: [...(row.editHistory ?? []),
      { date: request.at, by: 'ai', action: 'link', field: 'seons',
        evidence: { conversationId: request.conversationId, utteranceIds: [request.utteranceId] } }] };
  };
  return [...(a ? [] : [connect(left, right)]), ...(b ? [] : [connect(right, left)])];
}

/** Call after the evidence write has committed, outside any other owner lock.
 * This operation ensures membership only. Existing weights belong to the scoring path. */
export async function ensureEvidenceLink(storage: RelationStorage, link: EvidenceLink): Promise<number> {
  const { ownerId, hostId, sourceId, targetId, conversationId, utteranceId, label, at, weight } = link;
  if (![ownerId, hostId, sourceId, targetId, conversationId, utteranceId, label].every(valid)
    || sourceId === targetId || !Number.isSafeInteger(at) || at < 0 || !Number.isFinite(weight) || weight < 0) {
    throw new TypeError('Invalid relation request');
  }
  const request = { ownerId, hostId, sourceId, targetId, conversationId, utteranceId, label, at, weight };
  return storage.withOwnerLock(ownerId, async () => {
    const left = await storage.getJJum(ownerId, sourceId);
    const right = await storage.getJJum(ownerId, targetId);
    if (!left || !right || left.jjumId !== sourceId || right.jjumId !== targetId
      || left.schemaVersion !== right.schemaVersion
      || conversationRows([left, right], ownerId, hostId).length !== 2
      || !hasEvidence(left, request)) throw new Error('Unavailable relation or evidence');
    if (isFive(left) && isFive(right)) {
      const changes = linkFive(left, right, request);
      if (changes.length) await storage.putJJums(ownerId, changes);
      return changes.length;
    }
    if (isFive(left) || isFive(right) || left.schemaVersion !== 4 || right.schemaVersion !== 4)
      throw new Error('Unsupported record format');
    const changes = [addDirection(left, targetId, request), addDirection(right, sourceId, request)]
      .filter((row): row is JJum => row !== null);
    if (changes.length) await storage.putJJums(ownerId, changes);
    return changes.length;
  });
}
