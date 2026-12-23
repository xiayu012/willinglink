// 被投诉吵的一方（2026-12-23 读帖 1valcej，芝加哥公寓三楼：新搬来的楼下邻居嫌猫跑动吵，她铺了地毯、拆了猫架、把猫的东西搬出后屋，还是被罚 100 美元）。
// 原来的信只要规则、证据和听证，听证完了楼下照样听得见，她也还是不知道做到哪一步才算够，这件事没有结束的那天。
// 声音这种事，楼下可能真的很难受，她也可能真的只是正常过日子，两边在自己屋里都听不到对方听到的。所以缺的是三样：
//   一个说得清的标准；有人站到楼下那一户听一次，没听到也记下来；做了的几样算不算够，不够就只说差哪一样。
// 知道是哪一户投诉、还能说上话的，再给邻居一张字条：两周里记下时间和房间，一次只改一样，到期一起告诉董事会结果。
// 只是猜是谁投诉的（lbz0ex 一类），不出这张字条：那等于上门质问。不引法条。
import { greeting, human } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';

const NOISE = /\b(nois(?:e|es|y)|loud(?:ly|ness)?|bark(?:s|ing)?|footsteps?|foot ?falls?|stomp(?:s|ing)?|bang(?:s|ing)?|thump(?:s|ing)?|music|yell(?:s|ing)?|shout(?:s|ing)?|crying|quiet hours|decibels?)\b/i;
// 一次性的聚会，过后再去听没有意义。
const ONCE = /\b(part(?:y|ies)|gathering|barbecue|bbq|fireworks?)\b/i;
const DID = /\b(rugs?|pads?|padding|carpet(?:s|ed|ing)?|took|taken|moved|removed|added|installed|trained|turned (?:it |the \w+ )?down|stopped|switched|bought|put (?:down|in|up))\b/i;

export const noiseMatter = (/** @type {unknown[]} */ ...said) => NOISE.test(said.filter((x) => typeof x === 'string').join('. '));

/** 通知和罚款两封信共用的几条，接在编号清单里。list：清单前面已经写了“请寄给我”（通知那封）；together：邻居那张字条也一起出。 */
export function noiseAsks(/** @type {string} */ about, /** @type {string} */ side = '', { list = false, together = false } = {}) {
  if (!noiseMatter(about, side)) return [];
  const all = `${about}. ${side}`;
  return [
    'The standard the board uses for noise, and where it is written: quiet hours, a sound limit or a floor covering rule. If there is none, how the board tells the ordinary sounds of living in a home from a violation.',
    ...(ONCE.test(all) ? [] : [`${list ? 'A dated record of what a director or the manager hears' : 'Before anything is decided, have a director or the manager listen'} from the home that reported it, at the times it is usually reported, on two different days${list ? ' before anything is decided, also if nothing is heard.' : '. Please write down what was heard and when, also if nothing was heard, and send me that record.'}`]),
    ...(DID.test(side) ? ['Whether the steps I describe above settle this. If not, the one further step the board asks for, and confirmation that the matter is closed once it is done.'] : []),
    ...(together ? ['Whether the board will wait two weeks: I am proposing to the neighbor who reported it that we note the times together and tell you the result. If we both say it is settled, please close the matter in writing with no charge.'] : []),
  ];
}

/** 给投诉的那一户的字条。只在他说了知道是谁、也说得上话的时候出。 */
export function noiseNeighborNote({ about = '', side = '', neighbor = '', name = '', home = '', today = fineToday() }) {
  if (!noiseMatter(about, side)) return null;
  const t = (/** @type {string} */ x) => String(x ?? '').trim().replace(/[.\s]+$/, '');
  const until = human(addDays(today, 14));
  return [
    t(neighbor) ? greeting(t(neighbor)) : 'Hello neighbor,',
    '',
    'I know the sound from my home has been bothering you. I cannot hear what you hear, so I would like us to work out together what actually helps.',
    ...(DID.test(side) ? ['', 'You already know some of what I have changed. I do not want to keep changing things that make no difference to you.'] : []),
    '',
    `Could we try this until ${until}?`,
    '1. When it bothers you, write down the date, the time, the room you are in and what it sounds like. A text to me at that moment is just as good.',
    '2. I look at what was going on in my home at those times, change one thing at a time, and tell you what I changed and when.',
    '3. Once in that time, let me or someone from the board come and listen from your side while things are normal in mine.',
    `4. On ${until} we compare notes. If it is better, we tell the board together that it is settled. If it is not, we show the board the same list and ask it what else can be done, including the floor between us.`,
    '',
    'If another way suits you better, tell me.',
    'Thank you.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}
