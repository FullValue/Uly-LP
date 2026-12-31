import { fr, type Dict } from './fr';
import { en } from './en';
export type { Dict };
// Espaces insécables du français : jamais de « ? » seul en début de ligne, jamais « dis-moi » coupé en deux.
const typo = (s: string) => s.replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/(\d) (h|€)/g, '$1\u00a0$2').replace(/'/g, '’').replace(/(\w)-(moi|lui|les|en|nous|vous)\b/g, '$1-\u2060$2');
const deep = (v: any, f: (s: string) => string): any => typeof v === 'string' ? (v.startsWith('#') ? v : f(v)) : Array.isArray(v) ? v.map((x) => deep(x, f)) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, deep(x, f)])) : v;
export const dict: Record<'fr' | 'en', Dict> = { fr: deep(fr, typo), en: deep(en, (s) => s.replace(/'/g, '’')) };
