// 表上还空着的格子涂黄（2026-12-28 jimmy 同意：缺的留空、一眼看得见）。网页（app/court-forms.tsx）和邮件附件（hand-forms.mjs）用同一个。
// 用 pdf.js 自带的荧光笔批注，存进 PDF；格子本身不动，照样能打字、能手写。补上以后重新生成，黄色就没了。
const HIGHLIGHT = 9; // pdf.js AnnotationEditorType.HIGHLIGHT

/** @param {any} doc @param {{page: number, rect: number[]}[]} spots page 从 0 数 */
export function markOpen(doc, spots) {
  spots.forEach(({ page, rect: [ax, ay, bx, by] }, i) => {
    const [x1, x2] = [Math.min(ax, bx) - 1, Math.max(ax, bx) + 1], [y1, y2] = [Math.min(ay, by) - 1, Math.max(ay, by) + 1];
    doc.annotationStorage.setValue(`pdfjs_internal_editor_${i}`, {
      annotationType: HIGHLIGHT, color: [255, 214, 0], opacity: 0.55, thickness: 12, rotation: 0, pageIndex: page, structTreeParentId: null,
      rect: [x1, y1, x2, y2], quadPoints: [x1, y2, x2, y2, x1, y1, x2, y1], outlines: [[x1, y1, x2, y1, x2, y2, x1, y2]],
    });
  });
}
