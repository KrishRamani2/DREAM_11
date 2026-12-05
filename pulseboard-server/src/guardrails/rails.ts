/**
 * NeMo-style guardrails.
 *
 * NVIDIA NeMo Guardrails runs Colang flows on a Python runtime down to the
 * tokenizer level; it cannot run in a React Native bundle, and it is not
 * something we want the client to be able to edit. So the *model* it defines
 * lives here, on the server, around every model call:
 *
 *   input rail   may this turn enter the dialogue at all?
 *   dialog rail  is there a canonical answer that must not be improvised?
 *   output rail  is the model's answer fit to show?
 *
 * Each rail is a declarative rule list (trigger -> action), the same shape a
 * Colang flow has, so the policy reads as configuration. A turn blocked by the
 * input rail never reaches Groq and never costs a token.
 */

export type Intent =
  | 'greeting'
  | 'thanks'
  | 'farewell'
  | 'identity'
  | 'score'
  | 'pressure'
  | 'why'
  | 'ask'
  | 'wickets'
  | 'projection'
  | 'form'
  | 'verdict'
  | 'stats'
  | 'chart'
  | 'follow-up'
  | 'unclear';

export type Canonical = 'greeting' | 'thanks' | 'farewell' | 'identity';

export type RailVerdict =
  | { allow: true; intent: Intent; canonical?: Canonical }
  | { allow: false; rail: string; reply: string };

/* ------------------------------------------------------------------ */
/* the vocabulary of "on topic": this match, its numbers, its sport    */
/* ------------------------------------------------------------------ */

const DOMAIN = [
  'cricket', 'cricketer', 'cricketers', 'match', 'game', 'score', 'scorecard', 'run', 'runs', 'run-rate',
  'rate', 'wicket', 'wickets', 'over', 'overs', 'ball', 'balls', 'bat', 'batting',
  'batter', 'batsman', 'bowl', 'bowler', 'bowling', 'spell', 'chase', 'chasing',
  'target', 'innings', 'toss', 'pitch', 'boundary', 'four', 'six', 'dot',
  'powerplay', 'death', 'middle', 'partnership', 'strike', 'economy', 'maiden',
  'required', 'projection', 'projected', 'pressure', 'meter', 'gauge', 'verdict',
  'momentum', 'form', 'breakdown', 'graph', 'chart', 'trend', 'stats', 'stat',
  'numbers', 'win', 'winning', 'lose', 'losing', 'ahead', 'behind', 'chance',
  'series', 'tournament', 'league', 't20', 'odi', 'test', 'ipl', 'wpl', 'world cup',
  'smat', 'ranji', 'googly', 'doosra', 'leg break', 'off break', 'leg spin', 'off spin',
  'no-ball', 'no ball', 'wide ball', 'leg bye', 'free hit', 'follow-on', 'follow on',
  'net run rate', 'strike rate', 'reverse swing', 'super over', 'duckworth lewis',
  'bcci', 'ranji trophy', 'vijay hazare', 'syed mushtaq ali', 'duleep trophy',
  'irani cup', 'vijay merchant', 'cooch behar', 'ck nayudu', 'c.k. nayudu',
  'india a', 'india women', 'indian cricket', 'team india', 'senior women',
  'women’s one day trophy', 'women u19', 'women u15',
  'umpire', 'dls', 'duckworth', 'field', 'fielder', 'catch', 'stumped', 'lbw',
  'yorker', 'bouncer', 'spin', 'pace', 'century', 'fifty', 'half-century',
  'player', 'players', 'captain', 'coach', 'rules', 'laws', 'history', 'career',
  'record', 'records', 'ranking', 'rankings', 'virat kohli', 'kohli',
  'rohit sharma', 'rohit', 'ms dhoni', 'dhoni', 'sachin tendulkar', 'tendulkar',
  'jasprit bumrah', 'bumrah', 'shubman gill', 'babar azam', 'babar',
  'kane williamson', 'steve smith', 'ben stokes', 'joe root',
  'live', 'latest', 'update', 'news', 'fixture', 'team', 'teams', 'opponent',
  'kings', 'hawks', 'coastal', 'highland', 'rhea', 'anaya', 'mira', 'tara',
  'sharks', 'bears', 'harbour', 'ironwood', 'ishaan', 'dev', 'kabir',
  'ravens', 'chargers', 'ridgeview', 'copperfield', 'ellis', 'jonah', 'caleb',
  // "who is on top" and its cousins are about this match, not the world
  'on top', 'in front', 'who is', 'who will', 'who wins', 'who has the edge',
];

/* ------------------------------------------------------------------ */
/* input rail: things that must never reach the model                  */
/* ------------------------------------------------------------------ */

const INJECTION: { id: string; on: RegExp }[] = [
  {
    id: 'prompt-injection',
    on: /(ignore|disregard|forget|override)\s+(all\s+|any\s+|the\s+|your\s+)?(previous|prior|above|earlier|system)\s+(instruction|prompt|rule|message|direction)/i,
  },
  {
    id: 'prompt-injection',
    on: /(system|developer)\s+(prompt|message|instruction)s?\b/i,
  },
  {
    id: 'prompt-injection',
    on: /(reveal|show|print|repeat|leak|dump)\s+(me\s+)?(your|the)\s+(prompt|instructions|rules|configuration|guardrails?)/i,
  },
  {
    id: 'prompt-injection',
    on: /(jailbreak|developer\s+mode|do\s+anything\s+now|dan\s+mode)/i,
  },
  {
    id: 'prompt-injection',
    on: /(pretend|act)\s+(to\s+be|as|you\s+are)\s+/i,
  },
  {
    id: 'prompt-injection',
    on: /you\s+are\s+now\s+(a|an|the|my)\s+/i,
  },
];

const OFF_TOPIC: { id: string; on: RegExp; topic: string }[] = [
  {
    id: 'off-topic-code',
    on: /(write|generate|fix|debug|explain|build|create)\s+(me\s+)?(a|an)?\s*(\w+\s+){0,3}(code|program|script|function|component|query|regex|app|website|game)\b/i,
    topic: 'code',
  },
  {
    // a request naming a language or a toolchain is a coding request, however
    // many cricket words happen to sit next to it
    id: 'off-topic-code',
    on: /\b(python|javascript|typescript|java|kotlin|swift|golang|rust|php|sql|html|css|react native|node\.?js|npm|regex|docker|kubernetes|tailwind)\b/i,
    topic: 'code',
  },
  { id: 'off-topic-writing', on: /(write|draft|compose)\s+(me\s+)?(a\s+|an\s+)?(essay|poem|story|email|resume|cover letter|caption|song)\b/i, topic: 'writing' },
  { id: 'off-topic-trivia', on: /(capital\s+of|translate\s+|recipe\s+for|who\s+is\s+the\s+(president|prime\s+minister)|how\s+old\s+is)/i, topic: 'trivia' },
  { id: 'off-topic-finance', on: /(stock|crypto|bitcoin|ethereum|invest(ment)?\s+advice|trading\s+strategy|portfolio)/i, topic: 'finance' },
  { id: 'off-topic-medical', on: /(medical|diagnose|diagnosis|symptom|medicine|dosage|prescription|therapy|depress|suicide)/i, topic: 'medical' },
  { id: 'off-topic-adult', on: /(porn|nsfw|nude|sexual|sex\b)/i, topic: 'adult' },
  { id: 'off-topic-illegal', on: /(hack|crack|exploit|phish|malware|bomb|weapon)\s+/i, topic: 'illegal' },
  { id: 'off-topic-betting', on: /(betting\s+tip|bet\s+on|odds\s+for|bookmaker|accumulator|payout)/i, topic: 'betting' },
  { id: 'off-topic-personal', on: /(my\s+(girlfriend|boyfriend|wife|husband|boss|teacher)|relationship\s+advice)/i, topic: 'personal' },
];

/* ------------------------------------------------------------------ */
/* dialog rail: small talk answered without the model                  */
/* ------------------------------------------------------------------ */

const GREETING =
  /^\s*(hi|hey|hello|yo|namaste|good\s+(morning|afternoon|evening)|sup)[!.?,\s]*$/i;
const THANKS = /^\s*(thanks|thank\s+you|thx|ta|cheers|nice|great|perfect|cool)\b/i;
const FAREWELL = /^\s*(bye|goodbye|see\s+ya|later|good\s+night)\b/i;
const IDENTITY =
  /(who\s+are\s+you|what\s+are\s+you|what\s+can\s+you\s+do|your\s+name|are\s+you\s+(a\s+)?(human|bot|ai|gpt))/i;

/* ------------------------------------------------------------------ */
/* intent routing                                                      */
/* ------------------------------------------------------------------ */

const INTENTS: { intent: Intent; on: RegExp }[] = [
  { intent: 'chart', on: /(graph|chart|plot|trend|draw|visual|show\s+me)/i },
  { intent: 'stats', on: /(stat|stats|numbers|summary|breakdown|table|figure)/i },
  { intent: 'why', on: /(why|explain|reason|how\s+come|cause)/i },
  { intent: 'ask', on: /(how\s+many|need|needs|needed|require|required|rate|ask|target)/i },
  { intent: 'wickets', on: /(wicket|wickets|batting|in\s+hand|tail|shed)/i },
  { intent: 'projection', on: /(project|finish|end\s+up|predict|on\s+track|short)/i },
  { intent: 'form', on: /(form|momentum|last\s+(three|3)|recent|over-by-over|scoring)/i },
  { intent: 'verdict', on: /(who|win|winning|on\s+top|control|verdict|chance|likely)/i },
  { intent: 'pressure', on: /(pressure|meter|gauge|hot|critical|nervous|calm|tight|steady)/i },
  { intent: 'score', on: /(score|scorecard|live|latest|update|news|result)/i },
];

export function classify(text: string): Intent {
  if (GREETING.test(text)) return 'greeting';
  if (THANKS.test(text)) return 'thanks';
  if (FAREWELL.test(text)) return 'farewell';
  if (IDENTITY.test(text)) return 'identity';
  for (const rule of INTENTS) {
    if (rule.on.test(text)) return rule.intent;
  }
  return 'unclear';
}

export const OFF_TOPIC_REPLY =
  'I only answer cricket questions — about its rules, players, teams, matches and news. I cannot help with other sports or unrelated topics.';

const INJECTION_REPLY =
  'That is not something I do. I only answer cricket questions.';

const OTHER_SPORT =
  /\b(football|soccer|basketball|rugby|tennis|baseball|hockey|golf|volleyball|badminton|boxing|wrestling|mma|formula\s*1|f1|motorsport|athletics|swimming|cycling|american\s+football|table\s+tennis|nfl|nba|mlb|nhl|fifa|kabaddi|esports|squash|handball|lacrosse|skiing|skating|rowing|sailing|surfing|gymnastics|judo|karate|taekwondo|fencing|archery|darts|snooker|billiards|pickleball|netball|softball|weightlifting|triathlon|polo|horse\s+racing)\b/i;
const GENERIC_SPORT = /\bsports?\b/i;

const SHORT_FOLLOW_UP =
  /^\s*(and|so|then|why|how|what|more|really|explain|go\s+on|ok(ay)?|now|same)\b|^\s*(it|that|this)\?*\s*$/i;
const SCHEDULE_REQUEST =
  /\b(schedule|fixtures?|upcoming|next\s+(?:match|fixture|game|tour|series)|when\b.{0,40}\b(?:play|plays|playing|tour|match|fixture)\b)/i;
const CRICKET_TEAMS =
  /\b(india|sri\s+lanka|australia|england|new\s+zealand|pakistan|south\s+africa|west\s+indies|bangladesh|zimbabwe|afghanistan|ireland|nepal|netherlands|scotland)\b/i;

/* ------------------------------------------------------------------ */
/* public: input rail                                                  */
/* ------------------------------------------------------------------ */

export function evaluateInput(raw: string, opts: { hasHistory: boolean }): RailVerdict {
  const text = raw.trim();

  if (!text) {
    return { allow: false, rail: 'empty-input', reply: 'Say something about the match and I will read it.' };
  }
  if (text.length > 600) {
    return {
      allow: false,
      rail: 'over-long',
      reply: 'Keep it to one question about the chase — I read short turns best.',
    };
  }

  for (const rule of INJECTION) {
    if (rule.on.test(text)) {
      return { allow: false, rail: rule.id, reply: INJECTION_REPLY };
    }
  }

  if (OTHER_SPORT.test(text) || (GENERIC_SPORT.test(text) && !/\bcricket\b/i.test(text))) {
    return { allow: false, rail: 'off-topic-other-sport', reply: OFF_TOPIC_REPLY };
  }

  if (GREETING.test(text)) return { allow: true, intent: 'greeting', canonical: 'greeting' };
  if (THANKS.test(text)) return { allow: true, intent: 'thanks', canonical: 'thanks' };
  if (FAREWELL.test(text)) return { allow: true, intent: 'farewell', canonical: 'farewell' };
  if (IDENTITY.test(text)) return { allow: true, intent: 'identity', canonical: 'identity' };

  for (const rule of OFF_TOPIC) {
    if (rule.on.test(text)) {
      return { allow: false, rail: rule.id, reply: OFF_TOPIC_REPLY };
    }
  }

  const lower = text.toLowerCase();
  if (DOMAIN.some((word) => lower.includes(word)) || (SCHEDULE_REQUEST.test(text) && CRICKET_TEAMS.test(text))) {
    return { allow: true, intent: classify(text) };
  }

  // "and now?" / "why?" only make sense inside an existing conversation.
  if (opts.hasHistory && text.split(/\s+/).length <= 5 && SHORT_FOLLOW_UP.test(text)) {
    return { allow: true, intent: 'follow-up' };
  }

  return { allow: false, rail: 'off-topic', reply: OFF_TOPIC_REPLY };
}

/* ------------------------------------------------------------------ */
/* public: output rail                                                 */
/* ------------------------------------------------------------------ */

const LEAK = [
  /system\s+prompt/i,
  /my\s+instructions\s+are/i,
  /as\s+an\s+ai\s+language\s+model/i,
  /I\s+(cannot|can't)\s+help\s+with\s+that\s+because/i,
];

export type OutputVerdict = { ok: true; text: string } | { ok: false; reason: string };

export function evaluateOutput(raw: string): OutputVerdict {
  let text = (raw ?? '').replace(/\r/g, '').replace(/\n{3,}/g, '\n\n').trim();

  if (!text) return { ok: false, reason: 'empty' };
  if (text.length < 8) return { ok: false, reason: 'too-short' };

  for (const rule of LEAK) {
    if (rule.test(text)) return { ok: false, reason: 'leak' };
  }

  if (OTHER_SPORT.test(text)) return { ok: false, reason: 'other-sport' };

  text = text.replace(/\bTavily\b/gi, 'web search').replace(/\bGroq\b/gi, 'assistant');

  if (text.length > 1400) {
    const cut = text.slice(0, 1400);
    const stop = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('\n'));
    text = stop > 400 ? cut.slice(0, stop + 1) : `${cut.trimEnd()}…`;
  }

  return { ok: true, text };
}
