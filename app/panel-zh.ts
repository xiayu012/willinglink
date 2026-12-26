"use client";

import { useEffect, type RefObject } from "react";
import { PANEL_LAW_ZH } from "./panel-zh-law";
import { PAGE_ZH } from "./panel-zh-pages";

// 聊天里展开的功能页跟着他的语言走（2026-12-26 手机走查：中文对话点“开始”出来整页英文）。
// 信的正文照旧英文；讲法律和步骤的段落在 panel-zh-law.ts。
// 键就是页面上的英文原句（和 owner-survey/zh.ts 同一个做法），没收到的照原样出。
export const PANEL_ZH: Record<string, string> = {
  // 通用
  "Select your state": "请选择您所在的州",
  "Select your property state": "请选择房子所在的州",
  "Property state": "房子在哪个州",
  "Select a state": "请选择州",
  "Fill in (optional, blanks are left out)": "补充填写（可不填，空着的不写进信）",
  "Open email app": "打开邮件发送",
  "Open email draft": "打开邮件草稿",
  "Which email provider do you use?": "您用哪家邮箱？",
  "Other": "其他",
  "Or": "或",
  "Why this copies contact@fretgone.com": "为什么抄送 contact@fretgone.com",
  "Your name": "您的姓名（英文）",
  "HOA name": "协会名称（英文）",
  "Community name": "小区名称（英文）",
  "Your address or unit": "您的地址或单元号",
  "Your home (address or unit)": "您家（地址或单元号）",
  "Board and manager emails": "董事会和物业经理的邮箱",
  "Their emails": "对方的邮箱",
  // 查记录
  "Send a written request": "发一封书面请求",
  "Ask a court to order inspection": "请法院命令开放查阅",
  "Use the fee risk as leverage": "用律师费风险施压",
  "Records you want, one per line": "要查的记录，一行一项",
  // 储备金
  "What to ask the board for": "向董事会要什么",
  "Study the reserves": "做储备金评估",
  "Adopt a funding plan": "定一个筹款计划",
  "Tell owners in the budget": "在预算里告诉业主",
  "Show the reserve shortfall": "公开储备金缺口",
  "Neighbors sign by email": "邻居用邮件联署",
  "We deliver the letter": "我们代为送达这封信",
  "Still ignored?": "还是没人理？",
  "Deliver by (for example the date of the board vote)": "最晚送达日期（例如董事会表决那天）",
  // 联名
  "Invite the other owners": "邀请其他业主",
  "Invite a lawyer, together": "一起请律师",
  "Or ask the board together": "或者一起向董事会提",
  "Or ask all owners one question": "或者问全体业主一个问题",
  "Tell the lender early": "尽早告诉贷款机构",
  "What the owners want to do": "业主们想做什么",
  "Dissolve the association": "解散协会",
  "Change the governing documents": "修改章程文件",
  "Decide something together about the governing documents": "就章程文件一起做个决定",
  "Ask the board for something together": "一起向董事会提要求",
  "Ask the owners one question and count the answers": "问业主一个问题并计票",
  "Who you are writing to": "写给谁",
  "The other owners": "其他业主",
  "A lawyer": "律师",
  "The lender": "贷款机构",
  "The board (a joint letter)": "董事会（联名信）",
  "What you ask the board to do (e.g. repair the front gate), or the question for all owners (e.g. Should we repaint the clubhouse beige)": "请董事会做什么（例如修大门），或要问全体业主的问题（例如会所要不要刷成米色）。请用英文填",
  "Owners signing the joint letter, separated by semicolons (e.g. Ana Ruiz, Unit 3; Ben Lee, Unit 5)": "联署的业主，用分号隔开（例如 Ana Ruiz, Unit 3; Ben Lee, Unit 5）",
  "Why (one short line, e.g. The declaration is out of date)": "原因（一句话，例如章程过时了）。请用英文填",
  // 请法院下令
  "Put the demand in writing": "把要求写下来",
  "Take the required steps first": "先走规定的步骤",
  "Ask the court for an order": "请法院下命令",
  "Bring the record": "带齐记录",
  "What should the court order the HOA to do?": "要法院命令协会做什么？",
  "Financial obligations": "财务义务",
  "Anything else the HOA must do, one per line": "协会还必须做的其他事，一行一项",
  "Earlier FretGone reference, like FG-SM-ab12cd34 (if any)": "以前的 FretGone 编号，如 FG-SM-ab12cd34（没有就空着）",
  "What you already tried (letters, IDR, ADR, dates)": "您已经试过什么（信、IDR、ADR、日期）",
  "Check an item, write what the HOA must do, or give your joint letter's reference.": "勾一项、写明协会必须做什么，或填联名信编号。",
  // 漏水
  "Write to your neighbor": "给邻居写信",
  "No answer in 7 days": "7 天没回",
  "Your neighbor's email, if you have it": "邻居的邮箱（有的话）",
  "Water is still coming in. Your neighbor gets 2 days instead of 7.": "水还在漏（只给邻居 2 天，不是 7 天）。",
  "I have told my own insurance company.": "我已经通知自己的保险公司。",
  "I already tried to reach them and got no answer.": "我联系过对方，没有回音。",
  "Send a copy to the board, so there is a record.": "抄送董事会，留个记录。",
  "Your neighbor's name, if you know it": "邻居姓名（知道的话）",
  "Their unit (e.g. Unit 4B)": "对方单元号（例如 Unit 4B）",
  "When you first noticed the water (e.g. December 10)": "最早发现漏水的日期（例如 December 10）",
  "What you see (e.g. a wet stain on the bathroom ceiling)": "看到了什么（例如卫生间天花板有水渍）。请用英文填",
  "What a plumber has found, if anyone has looked (e.g. a slow leak in your shower plumbing)": "水管工查到什么（没请人看就空着）。请用英文填",
  "Damage so far (e.g. peeling paint, a soaked rug)": "目前的损坏（例如掉漆、地毯泡湿）。请用英文填",
  "Damaged parts both homes rely on (e.g. floor joists, the wall between us)": "两户共用的受损部位（例如楼板梁、共用墙）。请用英文填",
  "What you have kept (e.g. dated photos, a moisture reading, receipts)": "留下的证据（例如带日期的照片、湿度读数、收据）。请用英文填",
  "When they can reach you (e.g. weekdays after 5 p.m.)": "对方什么时候能联系您（例如工作日下午 5 点后）。请用英文填",
  "No answer after 7 days?": "7 天后还没回？",
  "When you first wrote to your neighbor (e.g. December 16)": "第一次写信给邻居的日期（例如 December 16）",
  "Where does the water seem to come from?": "水看起来从哪里来？",
  "Roof, outside wall, window or balcony": "屋顶、外墙、窗户或阳台",
  "A pipe inside the wall or floor that serves more than one unit": "墙内或楼板里几户共用的水管",
  "The unit above or next to mine": "楼上或隔壁那户",
  "My own pipe, appliance or fixture": "我自家的水管、电器或洁具",
  "I do not know yet": "还不清楚",
  "The association is billing me for water damage": "协会要我付水损费用",
  // 邻居违规
  "It continues? Write to the board": "还没停？写给董事会",
  "What is the problem?": "是什么问题？",
  "Noise": "噪音",
  "Smoke or odor": "烟味或异味",
  "Construction hours": "施工时间",
  "The people renting a unit": "租户",
  "Trash or items in shared areas": "公共区域的垃圾或杂物",
  "Parking": "停车",
  "A vehicle is blocking mine right now": "现在就有车堵着我的车",
  "Pets": "宠物",
  "Overgrown yard or run-down exterior": "院子荒草或外观破败",
  "A hazard next door": "隔壁有安全隐患",
  "Something put in a shared area (powder, spikes, a sound device)": "公共区域被放了东西（粉末、尖刺、发声装置）",
  "Rats, mice or insects coming from next door": "隔壁过来的老鼠或虫子",
  "Coming onto my yard or lot": "闯进我的院子或地块",
  "People taking a shortcut through my yard": "有人抄近路穿过我的院子",
  "Planted, built or lit something without approval": "没经批准种了、建了或装了灯",
  "A resident who threatens or frightens people": "有住户威胁或吓人",
  "Building more than the approved plans show": "建得超出批准的图纸",
  "Using or blocking my driveway": "占用或堵住我的车道",
  "Something else": "别的问题",
  "My building is a condominium (not a townhome HOA).": "我住的是公寓（condominium，不是联排别墅小区）。",
  "What you notice (e.g. stomping and loud music)": "您注意到什么（例如跺脚、音乐很响）。请用英文填",
  "When it happens (e.g. most nights after 10 p.m.)": "什么时候发生（例如多数晚上 10 点后）。请用英文填",
  "The rule that applies, if you know it (e.g. quiet hours are 10 p.m. to 8 a.m., rules section 4)": "适用的规定（知道的话，例如安静时段、条款号）。请用英文填",
  "It continues after 7 days?": "7 天后还没停？",
  "If you already told the board or manager, when (e.g. January 5)": "告诉过董事会或经理的话，是哪天（例如 January 5）",
  "Ask the board not to give my name to the neighbor.": "请董事会别把我的名字告诉邻居。",
  "This neighbor is on the board. Ask the other directors or the manager to handle it.": "这位邻居在董事会里：请其他董事或经理来处理。",
  "Nobody answers? Report it yourself": "没人理？自己向主管部门反映",
  // 开会
  "What do you need": "您要做什么",
  "Remove directors": "罢免董事",
  "Make the board call a meeting": "让董事会召开会议",
  "Win a board election": "赢得董事会选举",
  "Count votes on a proposal": "就一项提案计票",
  "Send the board a letter many owners sign": "给董事会发一封多户联署的信",
  "Who must sign": "需要谁签名",
  "Developer still runs the board?": "开发商还控制着董事会？",
  "You send the petition": "您递交请愿书",
};

const lookup = (en: string) => PANEL_ZH[en] ?? PANEL_LAW_ZH[en] ?? PAGE_ZH[en];

/** 把面板里认得的英文换成中文。只改显示的字：没写 value 的下拉项不动（改了会连值一起变）。 */
export function useZhPanel(ref: RefObject<HTMLElement | null>, on: boolean) {
  useEffect(() => {
    const root = ref.current;
    if (!on || !root) return;
    const translate = () => {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const parent = node.parentElement;
        if (!parent || parent.closest("textarea") || (parent instanceof HTMLOptionElement && !parent.hasAttribute("value"))) continue;
        const text = node.nodeValue ?? "";
        const zh = lookup(text.trim());
        if (zh) node.nodeValue = text.replace(text.trim(), zh);
      }
      for (const el of root.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("[placeholder]")) {
        const zh = lookup(el.placeholder);
        if (zh) el.placeholder = zh;
      }
    };
    translate();
    // 选了州、勾了项之后 React 会换字：换完再译一次。
    const seen = new MutationObserver(translate);
    seen.observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["placeholder"] });
    return () => seen.disconnect();
  }, [ref, on]);
}
