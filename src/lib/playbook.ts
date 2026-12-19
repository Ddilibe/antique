import playbookData from '../data/playbook.json';

export const PLAYBOOK_CATEGORIES = [
  'Self-Introduction',
  'Behavioral',
  'Technical',
  'System Design',
] as const;

export type PlaybookCategory = (typeof PLAYBOOK_CATEGORIES)[number];

export const IMPORTANCE_LEVELS = ['Must Know', 'High Priority', 'Good to Know'] as const;
export type Importance = (typeof IMPORTANCE_LEVELS)[number];

export const ORIGIN_TYPES = ['My Personal Script', 'Curated Best Answer'] as const;
export type Origin = (typeof ORIGIN_TYPES)[number];

export interface PlaybookEntry {
  id: string;
  question: string;
  category: PlaybookCategory | string;
  importance: Importance | string;
  origin: Origin | string;
  source?: string;
  tags: string[];
  keyPoints: string[];
  fullResponse: string;
  personalTwist?: string;
  followUps?: string[];
}

function normalize(raw: any): PlaybookEntry {
  return {
    id: String(raw.id ?? '').trim(),
    question: String(raw.question ?? '').trim(),
    category: String(raw.category ?? 'Behavioral').trim(),
    importance: String(raw.importance ?? 'Good to Know').trim(),
    origin: String(raw.origin ?? 'Curated Best Answer').trim(),
    source: raw.source ? String(raw.source) : '',
    tags: Array.isArray(raw.tags) ? raw.tags.map((t: unknown) => String(t).trim()).filter(Boolean) : [],
    keyPoints: Array.isArray(raw.keyPoints) ? raw.keyPoints.map((t: unknown) => String(t).trim()).filter(Boolean) : [],
    fullResponse: String(raw.fullResponse ?? '').trim(),
    personalTwist: raw.personalTwist ? String(raw.personalTwist) : '',
    followUps: Array.isArray(raw.followUps) ? raw.followUps.map((t: unknown) => String(t).trim()).filter(Boolean) : [],
  };
}

export function getPlaybook(): PlaybookEntry[] {
  return (playbookData as any[]).map(normalize).filter((e) => e.id && e.question);
}

export function getPlaybookById(id: string): PlaybookEntry | undefined {
  return getPlaybook().find((e) => e.id === id);
}

export function importanceRank(value: string): number {
  const idx = IMPORTANCE_LEVELS.indexOf(value as Importance);
  return idx === -1 ? 99 : idx;
}

export function sortByImportance(entries: PlaybookEntry[]): PlaybookEntry[] {
  return [...entries].sort((a, b) => {
    const d = importanceRank(a.importance) - importanceRank(b.importance);
    return d !== 0 ? d : a.question.localeCompare(b.question);
  });
}

export function getPlaybookTags(entries: PlaybookEntry[]): string[] {
  return [...new Set(entries.flatMap((e) => e.tags))].sort((a, b) => a.localeCompare(b));
}

export function importanceTone(value: string): 'must' | 'high' | 'good' {
  if (value === 'Must Know') return 'must';
  if (value === 'High Priority') return 'high';
  return 'good';
}

export function originTone(value: string): 'mine' | 'curated' {
  return value === 'My Personal Script' ? 'mine' : 'curated';
}
