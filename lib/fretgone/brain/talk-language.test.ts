// 说的是哪种话：英文里夹中文名字不算中文，日文不算中文，西班牙文不算英文。
import assert from "node:assert/strict";
import { test } from "node:test";
import { isChinese, spokenIn, talkIn } from "@/workers/gmail/talk-language.mjs";
import { stateName, withStateName } from "./state-name";

test("一段话", () => {
  for (const [said, lang] of [
    ["管理組合が私のフェンスに罰金を科しました。どうすればいいですか。", "ja"],
    ["Mi HOA me multó cien dólares por mi cerca. ¿Qué puedo hacer?", "es"],
    ["Mon syndic refuse de réparer le toit et je ne sais pas quoi faire.", "fr"],
    ["No pagues la multa todavía, porque la junta no te dio aviso.", "es"],
    ["La carta está lista. Revísala y dime si quieres cambiar algo.", "es"],
    ["Não pague a multa ainda, porque a administração não avisou você.", "pt"],
    ["Ne payez pas l'amende, la lettre est prête.", "fr"],
    ["Der Vorstand hat mir eine Strafe geschickt und ich weiß nicht warum.", "de"],
    ["José Muñoz, our board president, fined me fifty dollars.", "en"],
    ["The café on La Jolla Blvd is not the HOA's to close.", "en"],
    ["José Muñoz", "en"],
    ["관리사무소에서 벌금을 부과했습니다.", "ko"],
    ["My neighbor 王小明 parks in my spot every day. What can I do?", "en"],
    ["The board fined me. Ann 李, unit 4", "en"],
    ["Thank you,\n王小明", "en"],
    ["我在佛州的 HOA 罚了我 100 美元", "zh"],
    ["谢谢", "zh"], ["OK 谢谢", "zh"],
    ["帮我看看这封信\n\nDear Owner, you are fined one hundred dollars for the fence. Pay within ten days or we will place a lien on your home.", "zh"],
    ["ann@example.com 555-0100", ""],
  ] as const) assert.equal(spokenIn(said), lang, said);
  assert.ok(isChinese("物业收了我两次滞纳金。") && !isChinese("Board president: 王小明"));
});

test("整段对话", () => {
  assert.equal(talkIn(["物业罚了我一百美元，怎么办？", "thanks"]), "zh");
  assert.equal(talkIn(["物业罚了我一百美元，怎么办？", "Dear Owner, you are fined one hundred dollars for the fence on your lot."]), "zh");
  assert.equal(talkIn(["My HOA in Ohio fined me for a fence.", "Her name is 王小明 and she signs as treasurer of the board."]), "en");
  assert.equal(talkIn(["Mi HOA me multó cien dólares por mi cerca.", "ok"]), "es");
  assert.equal(talkIn([]), "en");
});

test("州写全名写缩写都认", () => {
  assert.deepEqual(["FL", "florida", "Florida", "Austin, TX", "D.C.", "nowhere", undefined].map(stateName), ["Florida", "Florida", "Florida", "Texas", "District of Columbia", "", ""]);
  assert.deepEqual(withStateName({ state: "TX", facts: { state: "fl", name: "Ann" } }), { state: "Texas", facts: { state: "Florida", name: "Ann" } });
  assert.deepEqual(withStateName({ id: "x" }), { id: "x" });
});
