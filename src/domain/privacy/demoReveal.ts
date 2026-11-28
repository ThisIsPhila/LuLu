export type DemoEntityPair = {
  original: string;
  replacement: string;
  label: 'Person' | 'Place' | 'Organisation' | 'Time';
};

export const DEMO_ENTITY_DEFAULTS: readonly DemoEntityPair[] = [
  { replacement: 'Vukani Logistics', original: 'Apex Freight', label: 'Organisation' },
  { replacement: 'Sipho', original: 'David', label: 'Person' },
  { replacement: 'Naledi', original: 'Thandi', label: 'Person' },
  { replacement: 'Zanele', original: 'Kagiso', label: 'Person' },
  { replacement: 'Maboneng', original: 'Rosebank', label: 'Place' },
  { replacement: 'Soweto', original: 'Alexandra', label: 'Place' },
  { replacement: 'the Nest', original: 'home', label: 'Place' },
  { replacement: 'Blue Moon', original: '9:00 pm', label: 'Time' },
];

const DEMO_ALIAS_LOOKUP = new Map<string, DemoEntityPair>(
  DEMO_ENTITY_DEFAULTS.map(pair => [pair.replacement.toLocaleLowerCase(), pair]),
);

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function containsWholeTerm(text: string, term: string): boolean {
  const pattern = new RegExp(`(?<![\\p{L}\\p{N}_])${escapeRegex(term)}(?![\\p{L}\\p{N}_])`, 'iu');
  return pattern.test(text);
}

/** Finds known demo replacement aliases present in a demo entry's text. */
export function extractDemoAliases(body: string): string[] {
  const ordered = ['Sipho', 'Naledi', 'Zanele', 'Vukani Logistics', 'Maboneng', 'Soweto', 'the Nest', 'Blue Moon'];
  return ordered.filter(alias => containsWholeTerm(body, alias));
}

export function demoEntityLabel(alias: string): DemoEntityPair['label'] | null {
  return DEMO_ALIAS_LOOKUP.get(alias.trim().toLocaleLowerCase())?.label ?? null;
}

function restoreFirstPersonPronouns(text: string): string {
  let out = text;
  out = out.replace(/\bherself\b/g, 'myself').replace(/\bHerself\b/g, 'Myself');
  out = out.replace(/\b[Ss]he['’]s\b/g, "I'm");
  out = out.replace(/\b[Ss]he['’]d\b/g, "I'd");
  out = out.replace(/\b[Ss]he['’]ll\b/g, "I'll");
  out = out.replace(/\b[Ss]he['’]ve\b/g, "I've");
  out = out.replace(/\b[Ss]he is\b/g, 'I am');
  out = out.replace(/\b[Ss]he was\b/g, 'I was');
  out = out.replace(/\b[Ss]he has\b/g, 'I have');
  out = out.replace(/\b[Ss]he\b/g, 'I');

  const objectNext =
    '(?=[.,;:!?)]|\\s+(?:and|or|but|that|which|who|when|while|because|although|until|since|as|if|to|for|with|from|into|onto|out|up|down|back|away|again|too|there|here|every|all|any|a|an|the|tea|coffee|dinner|supper|lunch|whether|what|why|how|in|on|at|by|off|over|under|through|before|after|so|yet|standing|sitting|crying|laughing|home)\\b|$)';
  out = out.replace(new RegExp(`\\b([Hh])er${objectNext}`, 'g'), (_match, initial: string) =>
    initial === 'H' ? 'Me' : 'me',
  );
  out = out.replace(/\bHer\b/g, 'My').replace(/\bher\b/g, 'my');
  return out;
}

export type DemoRevealData = {
  originalBody: string;
  pairs: DemoEntityPair[];
};

/** Reconstructs the synthetic original passage and original-to-replacement pairs for a demo entry. */
export function buildDemoRevealData(body: string, activeAliases: readonly string[]): DemoRevealData {
  const aliases = activeAliases.length ? activeAliases : extractDemoAliases(body);
  const pairs: DemoEntityPair[] = [];
  const seen = new Set<string>();

  for (const alias of aliases) {
    const match = DEMO_ALIAS_LOOKUP.get(alias.trim().toLocaleLowerCase());
    if (!match || seen.has(match.replacement.toLocaleLowerCase())) continue;
    seen.add(match.replacement.toLocaleLowerCase());
    pairs.push({ ...match, replacement: alias });
  }

  let originalBody = body;
  originalBody = originalBody.replace(/\b(?:at|in) the Nest\b/gi, 'at home');
  originalBody = originalBody.replace(/\bto the Nest\b/gi, 'home');
  originalBody = originalBody.replace(/\bfor the Nest\b/gi, 'for home');
  originalBody = originalBody.replace(/\bthe Nest\b/gi, 'home');

  for (const pair of [...DEMO_ENTITY_DEFAULTS].sort((a, b) => b.replacement.length - a.replacement.length)) {
    if (pair.replacement.toLocaleLowerCase() === 'the nest') continue;
    const pattern = new RegExp(`(?<![\\p{L}\\p{N}_])${escapeRegex(pair.replacement)}(?![\\p{L}\\p{N}_])`, 'giu');
    originalBody = originalBody.replace(pattern, pair.original);
  }

  originalBody = restoreFirstPersonPronouns(originalBody);
  return { originalBody, pairs };
}
