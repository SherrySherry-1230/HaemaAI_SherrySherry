import type { JJumMemoryAccess } from './types/jjumV5.ts';

const validHostId = (id: unknown): id is string => typeof id === 'string' && id.length > 0
  && id.length <= 512 && id.trim() === id && !/[\u0000-\u001f\u007f-\u009f]/u.test(id);

export function parseMemoryAccess(value: unknown): JJumMemoryAccess | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return;
  const grant = value as Record<string, unknown>;
  const fields = Object.keys(grant).length;
  if ((grant.scope === 'private' || grant.scope === 'public') && fields === 1) return { scope: grant.scope };
  if (grant.scope !== 'restricted' || fields !== 2 || !Array.isArray(grant.hostIds)) return;
  const hostIds = grant.hostIds;
  if (!hostIds.length || !hostIds.every(validHostId) || new Set(hostIds).size !== hostIds.length) return;
  return { scope: 'restricted', hostIds: [...hostIds] };
}

/** Both grants may be present in an old record. Only their intersection is allowed. */
export function resolveStoredAccess(current: unknown, legacy: unknown): JJumMemoryAccess | undefined {
  const currentGrant = parseMemoryAccess(current);
  const legacyGrant = parseMemoryAccess(legacy);
  if ((current !== undefined && !currentGrant) || (legacy !== undefined && !legacyGrant)) return;
  if (!currentGrant || !legacyGrant) return currentGrant ?? legacyGrant;
  if (currentGrant.scope === 'public') return legacyGrant;
  if (legacyGrant.scope === 'public') return currentGrant;
  if (currentGrant.scope !== 'restricted' || legacyGrant.scope !== 'restricted') return { scope: 'private' };
  const hostIds = currentGrant.hostIds.filter(id => legacyGrant.hostIds.includes(id));
  return hostIds.length ? { scope: 'restricted', hostIds } : { scope: 'private' };
}
