/* 给看不懂英语的家人的对照说明（2026-12-23）：中文或西语一行、英文一行，可以打印。注释不用 // 开头：// 会收给网站 AI 读。
起因：r/HOA 1l498w0，被告是不懂英语的父母，替他们看文件的是孩子。
最要紧的三句放最前：这是真的法院文件、哪天之前要交、签字的人必须先懂得自己签的是什么。
译文是为了看懂，不是法院文件，递交的只有英文那份；开头结尾都写明。本人写的事实不机器翻译，叫家人念给他听并核对。 */
import { answerDeadline, defendantsOf } from './answer-lawsuit.mjs';
import { aidFor, FIND_AID } from './answer-aid.mjs';
import { fineToday } from './fine-dispute.mjs';

export const FAMILY_LANGS = { zh: '中文', es: 'Español' };
const LOCALE = { en: 'en-US', zh: 'zh-CN', es: 'es-US' };
const day = (ymd, lang) => new Date(`${ymd}T12:00:00Z`).toLocaleDateString(LOCALE[lang], { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });

/** @returns {{ title: string, title2: string, note: string, sections: { head: string, head2: string, rows: [string, string][] }[] }} rows 每行是 [译文, 英文]。 */
export function familyPage(lang, p, today = fineToday()) {
  const zh = lang === 'zh';
  /** @returns {[string, string]} */
  const pick = (z, s, en) => [zh ? z : s, en];
  const d = answerDeadline(p, today);
  const who = defendantsOf(p.defendants).join(', ');
  const form = d.due && d.what !== 'answer';
  const noCase = p.papers === 'notice';
  const when = noCase
    ? pick('你们收到的还不是法院传票，但房子可能不经法院就被拍卖。今天就找律师或法律援助，查清有没有拍卖日期。', 'Lo que recibieron todavía no es una citación del tribunal, pero en algunos estados la casa se puede vender sin pasar por un tribunal. Llamen hoy a un abogado o a la ayuda legal y averigüen si hay fecha de venta.', 'This is not a court summons yet, but in some states a home can be sold without a court case. Call a lawyer or legal aid today and find out whether there is a sale date.')
    : !d.due
      ? pick('还算不出最后期限。今天打电话给法院书记官，问哪天之前要交答辩状。', 'Todavía no podemos calcular la fecha límite. Llamen hoy al secretario del tribunal y pregunten hasta qué día pueden presentar la contestación.', 'We cannot count the deadline yet. Call the court clerk today and ask for the last day to file an answer.')
      : d.past
        ? pick(`按我们的算法，最后一天是${day(d.due, 'zh')}，已经过了。今天就交，并找律师问怎么补救。`, `Según nuestro cálculo, el último día fue el ${day(d.due, 'es')}. Preséntenla hoy mismo y pregunten a un abogado cómo remediarlo.`, `By our count the last day was ${day(d.due, 'en')}. File today and ask a lawyer how to fix it.`)
        : d.fileBy < today
          ? pick(`期限到${day(d.due, 'zh')}为止，这几天法院多半不开门。今天就问能不能网上递交；不能的话，法院一开门就去交。`, `El plazo termina el ${day(d.due, 'es')} y es probable que el tribunal esté cerrado hasta entonces. Pregunten hoy si se puede presentar por internet; si no, vayan en cuanto abra.`, `The count ends on ${day(d.due, 'en')} and the court is likely closed until then. Ask today about filing online. If you cannot, go the minute it opens.`)
          : pick(`${day(d.fileBy, 'zh')}之前，必须把${form ? '出庭表（appearance form）' : '答辩状'}交到法院。越早越好。`, `${form ? 'El formulario de comparecencia (appearance form)' : 'La contestación'} tiene que estar en el tribunal a más tardar el ${day(d.fileBy, 'es')}. Cuanto antes, mejor.`, `The ${form ? 'appearance form' : 'answer'} must reach the court by ${day(d.fileBy, 'en')}. Sooner is better.`);
  const sections = [
    {
      head: zh ? '最要紧的事' : 'Lo más importante', head2: 'What matters most',
      rows: [
        noCase
          ? pick('协会说你们欠钱，这可能影响到房子。', 'La asociación dice que ustedes deben dinero, y eso puede afectar su casa.', 'The association says you owe money, and this can affect your home.')
          : pick('协会把你们告上了法院。这是真的法院文件，不是广告。', 'La asociación los demandó. Son papeles de un tribunal de verdad, no publicidad.', 'The association is suing you. These are real court papers, not advertising.'),
        when,
        ...(noCase ? [] : [
          pick('传票和法院书记官说的日期最准。今天打电话去核对。', 'Valen la fecha de la citación y lo que diga el secretario del tribunal. Llamen hoy para confirmarla.', 'The summons and the court clerk control. Call today and confirm the day.'),
          pick('不回应的话，协会可能不用听你们解释就赢，甚至可以要求拍卖房子。', 'Si no contestan, la asociación puede ganar sin que el juez los escuche, y puede llegar a pedir la venta de la casa.', 'If you do not answer, the association can win without you being heard, and may ask to sell the home.'),
        ]),
        pick('打电话给协会、写信或付钱，都不会让法院的期限停下来。', 'Llamar, escribir o pagar a la asociación no detiene el plazo del tribunal.', 'Calling, writing to or paying the association does not stop a court deadline.'),
      ],
    },
    ...(noCase ? [] : [{
      head: zh ? '签字之前' : 'Antes de firmar', head2: 'Before you sign',
      rows: [
        pick(`文件上列为被告的每个人都要自己签字${who ? `：${who}` : ''}。孩子可以翻译、打字，但不能替你签，也不能在法庭上替你说话。`, `Cada persona demandada firma por sí misma${who ? `: ${who}` : ''}. Los hijos pueden traducir y escribir, pero no pueden firmar ni hablar ante el juez por ustedes.`, `Everyone being sued signs for themselves${who ? `: ${who}` : ''}. Your children can translate and type, but cannot sign for you or speak for you in court.`),
        pick('请家人把答辩状从头到尾念给你听。有一句不对，就先改再签。', 'Pidan a un familiar que les lea toda la contestación en su idioma. Si algo no es exacto, corríjanlo antes de firmar.', 'Have someone read you the whole answer in your language. If anything is not exactly right, fix it before you sign.'),
        pick('“承认”：这一段写的是真的。', '“Admit” (admitir): lo que dice ese párrafo es verdad.', 'Admit: what that paragraph says is true.'),
        pick('“否认”：这一段写的不对。知道是真的，就不要否认。', '“Deny” (negar): lo que dice ese párrafo no es verdad. No nieguen algo que saben que es cierto.', 'Deny: what that paragraph says is not true. Do not deny something you know is true.'),
        pick('“不知道”：你没办法知道这一段是真是假。', '“Do not have enough knowledge” (no saber): no tienen manera de saber si es verdad.', 'Do not have enough knowledge: you have no way to know if it is true.'),
        pick('没有特别写到的段落，答辩状里一律写成否认。', 'Los párrafos que no se mencionan quedan negados en la contestación.', 'The answer denies every paragraph it does not mention.'),
      ],
    }]),
    {
      head: zh ? '去哪里找人帮忙' : 'Dónde pedir ayuda', head2: 'Where to get help',
      rows: [
        ...aidFor(p.state).filter((a) => a.phone).map((a) => pick(`免费法律援助：${a.name}，电话 ${a.phone}${a.senior ? '（老年人专线）' : ''}`, `Ayuda legal gratuita: ${a.name}, teléfono ${a.phone}${a.senior ? ' (para personas mayores)' : ''}`, `Free legal help: ${a.name}, ${a.phone}${a.senior ? ' (for older people)' : ''}`)),
        pick(`按地址找免费法律援助：${FIND_AID.url}。也可以拨 211。`, `Busque ayuda legal gratuita en su zona: ${FIND_AID.url}. También pueden marcar 211.`, `Find free legal aid near you: ${FIND_AID.url}. You can also dial 211.`),
        pick('接通后可以先说这句英文：“I need a Chinese interpreter.”（我需要中文翻译。）', 'Al llamar pueden decir en inglés: “I need a Spanish interpreter.” (Necesito un intérprete de español).', `When they answer, say: "I need a ${zh ? 'Chinese' : 'Spanish'} interpreter."`),
        pick('再说这句：“We were sued by our HOA. Our deadline is close.”（协会告了我们，期限快到了。）', 'Luego digan: “We were sued by our HOA. Our deadline is close.” (La asociación nos demandó y el plazo está cerca).', 'Then say: "We were sued by our HOA. Our deadline is close."'),
        pick('向法院要翻译，越早说越好。', 'Pidan un intérprete al tribunal lo antes posible.', 'Ask the court for an interpreter as early as you can.'),
        pick('有人主动打电话说能保住房子、要先收钱，或者要你把房子过户给他，先不要答应，问过律师再说。', 'Si alguien los llama, promete salvar la casa y pide dinero por adelantado o que le pasen la escritura, no acepten sin hablar antes con un abogado.', 'If someone calls, promises to save the home and wants money first or the deed, do not agree before you talk to a lawyer.'),
      ],
    },
    {
      head: zh ? '文件上常见的词' : 'Palabras que verán en los papeles', head2: 'Words you will see',
      rows: [
        pick('传票：法院通知你被告了', 'Citación: el tribunal les avisa que los demandaron', 'Summons'),
        pick('起诉状：协会写的，说你们做了什么、要什么', 'Demanda: lo que la asociación dice y lo que pide', 'Complaint'),
        pick('原告：告你们的一方，这里是协会', 'Demandante: quien demanda, aquí la asociación', 'Plaintiff'),
        pick('被告：被告的人，这里是你们', 'Demandado: la persona demandada, aquí ustedes', 'Defendant'),
        pick('答辩状：你们给法院的书面回应', 'Contestación: su respuesta por escrito al tribunal', 'Answer'),
        pick('缺席判决：没按时回应，对方直接赢', 'Fallo en rebeldía: la otra parte gana porque no se contestó a tiempo', 'Default judgment'),
        pick('留置权：登记在房子上的欠款', 'Gravamen: una deuda registrada contra la casa', 'Lien'),
        pick('止赎：为了还债把房子卖掉', 'Ejecución hipotecaria o de gravamen: vender la casa para cobrar una deuda', 'Foreclosure'),
        pick('开庭：见法官的日子，一定要去', 'Audiencia: el día ante el juez. No falten', 'Hearing'),
        pick('书记官：法院收文件的人，可以告诉你日期和手续，不能告诉你该怎么辩', 'Secretario del tribunal: recibe los papeles; informa fechas y trámites, no da consejos legales', 'Clerk'),
      ],
    },
  ];
  return {
    title: zh ? '家人看的说明' : 'Explicación para la familia',
    title2: `${noCase ? 'About the papers from the association' : 'About the lawsuit'}. For reading only. Only the English answer goes to the court.`,
    note: zh ? '这一页只是帮你看懂，不是法院文件，也不是法律意见。交给法院的是英文那份。' : 'Esta hoja es solo para entender. No es un documento del tribunal ni consejo legal. Al tribunal se entrega la versión en inglés.',
    sections,
  };
}

/** 打印和复制用的纯文字。 */
export const familyText = (page) => [page.title, page.title2, '', page.note, ...page.sections.flatMap((s) => ['', `${s.head} / ${s.head2}`, ...s.rows.flatMap(([a, b]) => [`• ${a}`, `   ${b}`])])].join('\n');
