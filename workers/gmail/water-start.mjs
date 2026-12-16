// “水进来了，从哪开始”的入口（2026-12-16，漏水堆里 29% 的帖子是新业主只问“谁负责、我该做什么”，
// 不知道该发哪一封信）。三问太多，一问就够：水看起来从哪来 → 指到对的那一封信，附一句为什么。
// 说法来自这些帖子评论里的共识（不是法律结论）：公共部分一般归协会，“石膏板往里”一般归业主，最终看管理文件；
// 邻居之间的损坏是业主对业主，走保险。对“自己的东西”我们诚实说：先打保险，信帮不上。
export const WATER_CHOICES = [
  { id: 'roof_wall', label: 'Roof, outside wall, window or balcony', href: '#repair-preview', cta: 'Get a repair done', why: 'The roof, outside walls and shared parts are usually the association\'s to fix. Ask the board in writing, with dates, and ask whether it has told its insurer.' },
  { id: 'shared_pipe', label: 'A pipe inside the wall or floor that serves more than one unit', href: '#repair-preview', cta: 'Get a repair done', why: 'Shared pipes are usually the association\'s. Report it in writing now so there is a record, and ask who owns the pipe under your governing documents.' },
  { id: 'neighbor', label: 'The unit above or next to mine', href: '#neighbor-leak-preview', cta: 'Water from your neighbor\'s unit', why: 'Damage between neighbors is usually between the two owners and their insurers, not the board. Write to your neighbor and ask for their insurer and claim number.' },
  { id: 'own', label: 'My own pipe, appliance or fixture', href: '', cta: '', why: 'This is usually yours. Call your insurance company first and keep every receipt. If it also damaged a common area or another unit, tell the association in writing. Our letters will not help you here, and we will not pretend they do.' },
  { id: 'unknown', label: 'I do not know yet', href: '#repair-preview', cta: 'Get a repair done', why: 'Tell the association in writing now, with photos and dates, and ask it to find the source. A written report protects you whoever turns out to be responsible.' },
  { id: 'charged', label: 'The association is billing me for water damage', href: '#account-dispute-preview', cta: 'Dispute a charge', why: 'A charge needs a reason, evidence and, in many places, notice and a hearing first. Ask for the invoice, the evidence and the rule behind it.' },
];

export function waterRoute(id) {
  return WATER_CHOICES.find((c) => c.id === id) || null;
}
