// 这一轮递上的功能里，有没有办的不是写信这件事的：签名链接、问每一户、照片记录、法院表格、向政府举报、紧急维修。
// 有的话不再替他追加“写出来”那一轮（2026-12-26 考卷：要罢免董事，签名页已经递上，又多写了一封要填八处的信）。
// 写信类的功能照旧接着写，哪怕它有自己的页面（2026-12-26 手机走查：他明说“帮我写信给董事会”，递了邻居漏水那一页，信却没出来）。
const NOT_LETTERS = new Set(["petition", "ask-owners", "photo-log", "inspection", "court-records", "harassment-order", "report-hazard", "emergency"]);

/** 法院禁止令管的是那个人，管不了董事会：他的话里牵涉到董事会、物业的，给董事会的信照写（2026-12-26 斧头案：骂孩子、拿斧头的就是董事）。 */
const COURT = new Set(["harassment-order", "photo-log"]);
const BOARD = /\b(?:hoa|board|association|management|manager|director|president)\b|业委会|董事|物业|协会|理事/i;
export const ownPlace = (offers: readonly { id: string }[] | undefined, said = "") =>
  Boolean(offers?.some(({ id }) => NOT_LETTERS.has(id) && !(COURT.has(id) && BOARD.test(said))));

/** 递了禁止令，信就不能是写给那个人本人的：正在申请禁止令，自己又去联系他，会坏事。认得出是写给董事会、物业、警局这些的才留。 */
export const toOffice = (letter: string) => {
  const head = letter.split("\n").filter((l) => l.trim()).slice(0, 6).join("\n");
  return /\b(?:board|directors?|association|management|manager|police|sheriff|chief|department|office|attorney|court)\b|业委会|董事会|物业|警/i.test(head) && !/^\s*(?:dear|hi|hello)\s+(?:neighbou?r|mr\.?|ms\.?|mrs\.?)\b/im.test(head);
};
