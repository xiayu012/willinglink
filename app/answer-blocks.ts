// 把回话的字分成段落、小标题、引用、列表、出处（answer-text.tsx 画出来）。
type Block = { kind: "p" | "h" | "quote" | "ul" | "ol" | "cite"; items: { text: string; n?: number }[] };

export function blocks(text: string): Block[] {
  const out: Block[] = [];
  let open: Block | undefined;
  const add = (kind: Block["kind"], item: { text: string; n?: number }) => {
    if (open?.kind !== kind) out.push((open = { kind, items: [] }));
    open.items.push(item);
  };
  for (const line of text.replace(/\u2063/g, "").split("\n")) {
    let m: RegExpExecArray | null;
    if (!line.trim()) open = undefined;
    else if ((m = /^#{1,6}\s+(.*)$/.exec(line))) { add("h", { text: m[1] }); open = undefined; }
    else if ((m = /^>\s?(.*)$/.exec(line.trimStart()))) add("quote", { text: m[1] });
    else if ((m = /^\s*[-*•]\s+(.*)$/.exec(line))) add("ul", { text: m[1] });
    else if ((m = /^\s*(\d{1,3})[.)]\s+(.*)$/.exec(line))) add("ol", { text: m[2], n: Number(m[1]) });
    else if ((m = /^\[(\d{1,2})\]\s+(.*)$/.exec(line))) add("cite", { text: m[2], n: Number(m[1]) });
    // 列表项换行接着写的（缩进）归上一项。
    else if ((open?.kind === "ul" || open?.kind === "ol") && /^\s+/.test(line)) open.items[open.items.length - 1].text += `\n${line.trim()}`;
    else add("p", { text: line });
  }
  return out;
}
