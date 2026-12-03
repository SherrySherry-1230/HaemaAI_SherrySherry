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

const word = /[\p{L}\p{M}\p{N}_]/u;
const incomplete = /[\u1100-\u11ff\u3130-\u318f\ua960-\ua97f\ud7b0-\ud7ff]/u;
// A bounded suffix grammar; arbitrary Korean word endings are not particles.
const suffix = /^(?:(?:에게서|한테서|께서|으로부터|로부터|에서부터|에서|에게|한테|께|으로|로|부터|까지|처럼|보다|하고|이랑|랑|이나|나|이|가|은|는|을|를|와|과|의|도|만|에)(?:는|은|도|만|라도)?|에겐|한텐|께선|이라고|라고|이라는|라는|입니다|이에요|예요|이야|야|아)(?![\p{L}\p{M}\p{N}_])/u;
const normalize = (value: string): string => value.normalize('NFC').toLowerCase();
const escape = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const previous = (value: string, at: number): string => [...value.slice(Math.max(0, at - 2), at)].at(-1) ?? '';
const following = (value: string): string => value ? String.fromCodePoint(value.codePointAt(0)!) : '';

function rightBoundary(text: string, end: number): boolean {
  const after = text.slice(end);
  return !word.test(following(after)) || suffix.test(after);
}

/**
 * Call with records already restricted to the current owner's and host's access.
 * Search copies use NFC and case folding. Stored names, aliases and text are untouched.
 * Longer explicit names suppress contained shorter matches, without merging IDs.
 */
export function findKoreanCandidates(
  text: string,
  records: readonly CandidateRecord[],
  options: { phase?: 'typing' | 'submitted' } = {},
): CandidateMatch[] {
  const search = normalize(text);
  if (!search.trim()) return [];
  const hits: (CandidateLabelMatch & { jjumId: string })[] = [];
  for (const record of records) {
    const labels = [
      ...[record.jjumName, ...(record.aliases ?? [])].map(label => ({ label, matchedBy: 'name' as const })),
      ...(record.jjtags ?? []).map(label => ({ label, matchedBy: 'tag' as const })),
    ];
    for (const { label, matchedBy } of labels) {
      const term = normalize(label.trim());
      if (!term || incomplete.test(term)) continue;
      // Only Hangul-only labels allow intra-name whitespace changes.
      const flexible = /^[가-힣\s]+$/u.test(term) && term.replace(/\s/gu, '').length > 1;
      const pattern = flexible
        ? [...term.replace(/\s/gu, '')].map(escape).join('\\s*')
        : term.split(/\s+/u).map(escape).join('\\s+');
      const expression = new RegExp(pattern, 'gu');
      for (let match = expression.exec(search); match; match = expression.exec(search)) {
        const start = match.index;
        const end = start + match[0].length;
        if (word.test(previous(search, start)) || !rightBoundary(search, end)) continue;
        hits.push({ jjumId: record.jjumId, matchedBy, label,
          kind: match[0] === term ? 'literal' : 'spacing', start, end });
      }
      if (options.phase !== 'typing' || matchedBy !== 'name') continue;
      const fragment = search.match(/(?:^|[^\p{L}\p{M}\p{N}_])([가-힣]{2,})$/u);
      const prefix = fragment?.[1];
      if (prefix && term.startsWith(prefix) && prefix.length < term.length) {
        hits.push({ jjumId: record.jjumId, matchedBy, label, kind: 'prefix',
          start: search.length - prefix.length, end: search.length });
      }
    }
  }
  // Equal spans remain ambiguous: identical names may belong to different IDs.
  let coveringEnd = -1;
  let coveringStart = -1;
  const longest = hits.sort((a, b) => a.start - b.start || b.end - a.end).filter(hit => {
    const contained = coveringEnd > hit.end || (coveringEnd === hit.end && coveringStart < hit.start);
    if (hit.matchedBy === 'name' && hit.kind !== 'prefix' && hit.end > coveringEnd) {
      coveringEnd = hit.end;
      coveringStart = hit.start;
    }
    return !contained;
  });
  const selected = new Map<string, CandidateMatch>();
  for (const hit of longest.sort((a, b) =>
    Number(a.kind === 'prefix') - Number(b.kind === 'prefix')
    || Number(a.matchedBy === 'tag') - Number(b.matchedBy === 'tag')
    || a.start - b.start || b.end - a.end)) {
    const { jjumId, ...labelMatch } = hit;
    const existing = selected.get(jjumId);
    if (!existing) selected.set(jjumId, { ...hit, matches: [labelMatch] });
    else if (!existing.matches.some(match => match.matchedBy === hit.matchedBy
      && normalize(match.label.trim()) === normalize(hit.label.trim()))) existing.matches.push(labelMatch);
  }
  return [...selected.values()];
}
