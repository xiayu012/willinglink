/* 屋顶工、搬家公司的大车会不会压坏小区的路，压坏了谁赔（2026-12-23，r/fuckHOA 1xujhw9：会长在群里说送瓦的大卡车不该进来，
 * 压坏了路由业主负责；同类帖 1ixzvbx：施工完两个月协会说承包商弄坏了路面，要业主重铺整个尽头路，请铺路公司来看，说只是正常磨损）。
 * 协会担心得有道理：路要是小区自己的，修路的钱是大家出。业主担心得也有道理：路每天都有垃圾车在走，不能事后都算在一家头上。
 * 所以不争谁对，先把三件事定下来：路归谁、哪一条限制了卡车；施工前后各拍一次路面；真有新损坏，先找弄坏的那家公司和它的保险。
 * 责任怎么分要看小区文件，这里不引法条，也不说业主一定不用赔。 */
const t = (/** @type {unknown} */ x) => String(x ?? '').trim().replace(/\s+/g, ' ');

const BIG = /\b(trucks?|dumpsters?|roofers?|shingles|contractors?|movers|moving (?:company|van)|cranes?|heavy equipment|deliver(?:y|ies))\b/i;
const ROAD = /\b(streets?|roads?|roadway|pavement|asphalt|cul-de-sac|curbs?)\b/i;
const HARM = /\b(damag\w*|crack\w*|broke\w*|ruin\w*|tear up|tore up|wear)\b/i;
/** 问的是施工或送货的车会不会弄坏路、谁赔。只问停车的不算。 */
export const roadJob = (/** @type {string} */ said) => BIG.test(said) && ROAD.test(said) && HARM.test(said);

/** 书面答复那封信里多问的两条，和一个两边都能接受的办法。 */
export const ROAD_ASKS = [
  '4. Whether our streets belong to the association or the city, and the section of the city code or our documents that limits delivery trucks.',
  '5. How the association would show that damage came from one delivery, and not from garbage trucks, other deliveries or age.',
  '',
  'A suggestion that protects the streets and every owner: take dated photos of the street before and after a roof or other large job. If there is new damage, ask the company that caused it and its insurer first. If the cause is not clear, let a paving company both sides accept look at it before anyone is charged.',
];

/** 给业主自己请的屋顶工、搬家公司：约送货日期之前先说清。 @param {{ name?: string, home?: string }} p */
export function roadContractorNote({ name = '', home = '' }) {
  return [
    'Hello,',
    '',
    `Before we set a delivery date for the work at ${t(home) || 'my home'}, please confirm these points by email. My community is concerned about heavy trucks on its streets.`,
    '',
    '1. The size and loaded weight of the largest truck, including your supplier\'s truck and any dumpster, and where each will stop.',
    '2. Whether the materials can be unloaded at the entrance and brought in by forklift, or come on a smaller truck, and what that would cost.',
    '3. That boards will be placed under a dumpster, a forklift or a truck\'s supports wherever they stand on pavement.',
    '4. That your company will repair any damage your crew or your supplier causes to the street, curb or common area.',
    '5. Your current certificate of insurance, for general liability and for vehicles.',
    '',
    'Please put points 1 to 4 in our written agreement. I will take dated photos of the street before the first delivery and after the last one, and send you copies.',
    ...([t(name), t(home)].some(Boolean) ? ['', ...[t(name), t(home)].filter(Boolean)] : []),
  ].join('\n');
}

export const ROAD_STEPS = [
  { title: 'Before a big delivery, photograph the street', text: 'Walk from the entrance to your home on the day before and take dated photos of the pavement and curbs. Do it again when the last truck has left. It takes ten minutes, and it answers most claims made months later.' },
  { title: 'Settle the delivery with your contractor', text: 'The second note below asks your roofer or mover how the truck will come in, and to repair what it breaks. Send it before you sign or before the date is set.' },
];
