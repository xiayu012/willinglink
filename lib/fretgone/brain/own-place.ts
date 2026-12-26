// 这一轮递上的功能里，有没有办的不是写信这件事的：签名链接、问每一户、照片记录、法院表格、向政府举报、紧急维修。
// 有的话不再替他追加“写出来”那一轮（2026-12-26 考卷：要罢免董事，签名页已经递上，又多写了一封要填八处的信）。
// 写信类的功能照旧接着写，哪怕它有自己的页面（2026-12-26 手机走查：他明说“帮我写信给董事会”，递了邻居漏水那一页，信却没出来）。
const NOT_LETTERS = new Set(["petition", "ask-owners", "photo-log", "inspection", "court-records", "harassment-order", "report-hazard", "emergency"]);

export const ownPlace = (offers: readonly { id: string }[] | undefined) => Boolean(offers?.some(({ id }) => NOT_LETTERS.has(id)));
