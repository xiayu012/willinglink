// 递交日期和回执接回原对话（2026-12-26）：页面上点“发给我们”那一下记下编号和浏览器（flow=filing_ref），
// 收到 FILED / [FG-CD] 邮件后由代码写一句固定话，走网页现成的通道（flow=correction）接进那段对话。不叫模型。
// 不走发件表：这是回执，不等他回话，也不该换渠道再发一遍（邮件回执本来就发了）。

/** @param {any} db @param {string} ref @param {{ en: string, zh: string }} words */
export async function filingReceipt(db, ref, words) {
  try {
    const [tap] = await db`select vid, detail from fretgone.funnel_event where flow='filing_ref' and ref=${ref} and vid is not null order by id limit 1`;
    if (!tap?.vid) return false;
    const key = `web:${tap.vid}`;
    const text = tap.detail === 'zh' ? words.zh : words.en;
    // 同一句只接一次（同一封邮件再来、他又发一遍）。
    await db`insert into fretgone.funnel_event (flow, step, ref, detail) select 'correction', ${key}, 'waiting', ${text}
      where not exists (select 1 from fretgone.funnel_event where flow='correction' and step=${key} and detail=${text})`;
    return true;
  } catch (e) {
    console.error('Filing receipt not noted:', ref, /** @type {Error} */ (e).message);
    return false;
  }
}
