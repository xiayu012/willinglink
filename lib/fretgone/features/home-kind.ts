// 很多州 HOA 和公寓是两部法，说不清时两段都印。用户说了自己住哪一种，就只留那一段（2026-12-22：写了独栋 HOA 的人，信里还印着公寓法）。
export type HomeKind = "hoa" | "condo" | "";

export function homeKind(said: string): HomeKind {
  const condo = /\bcondo(s|minium)?\b|公寓/i.test(said);
  const house = /single[- ]family|\bSFH\b|town ?ho(me|use)|独栋|联排/i.test(said);
  return condo === house ? "" : condo ? "condo" : "hoa";
}

const CONDO = /^If (instead )?this is a condominium/;
const OTHER = /^If (this is an? (planned community|homeowners|property owners|common[- ]interest|association governed)|this community is governed)/;

export function onlyTheirKind(body: string, kind: unknown) {
  if (kind !== "hoa" && kind !== "condo") return body;
  const paragraphs = body.split("\n\n");
  // 只有两种都在时才删：只有一段的信照旧，免得把唯一的法条删掉。
  if (!paragraphs.some((p) => CONDO.test(p)) || !paragraphs.some((p) => OTHER.test(p))) return body;
  return paragraphs
    .filter((p) => (kind === "hoa" ? !CONDO.test(p) : !OTHER.test(p)))
    .map((p) => p.replace(/^If instead this is/, "If this is"))
    .join("\n\n");
}
