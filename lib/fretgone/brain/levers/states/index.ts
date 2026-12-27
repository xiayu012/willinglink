// 哪个州的招对着原文看过，只认这里的州文件。一州一个文件，要加新州就在下面接一行。
// 表一旦不空：rows 里那个州 read: true、但不在表里的，一律当没读过；null = 原文不支持这一招，删掉这个州。
// note 写原文到底说到哪一步，招的通用说法比条文说得多时以 note 为准；不写就用 rows 里原来的。
import type { Lever, State } from "../types";
import florida from "./florida";
import california from "./california";
import texas from "./texas";
import illinois from "./illinois";
import northCarolina from "./north-carolina";
import washington from "./washington";
import colorado from "./colorado";
import georgia from "./georgia";
import arizona from "./arizona";
import virginia from "./virginia";
import newJersey from "./new-jersey";
import newYork from "./new-york";
import massachusetts from "./massachusetts";
import indiana from "./indiana";
import missouri from "./missouri";
import wisconsin from "./wisconsin";
import alabama from "./alabama";
import louisiana from "./louisiana";
import nevada from "./nevada";
import oregon from "./oregon";
import minnesota from "./minnesota";
import maryland from "./maryland";
import pennsylvania from "./pennsylvania";
import ohio from "./ohio";
import michigan from "./michigan";
import southCarolina from "./south-carolina";
import tennessee from "./tennessee";
import connecticut from "./connecticut";
import delaware from "./delaware";
import vermont from "./vermont";
import hawaii from "./hawaii";
import utah from "./utah";
import districtOfColumbia from "./district-of-columbia";
import kansas from "./kansas";
import nebraska from "./nebraska";
import newHampshire from "./new-hampshire";
import idaho from "./idaho";
import montana from "./montana";
import iowa from "./iowa";
import westVirginia from "./west-virginia";
import alaska from "./alaska";
import newMexico from "./new-mexico";
import rhodeIsland from "./rhode-island";
import maine from "./maine";
import oklahoma from "./oklahoma";
import kentucky from "./kentucky";

export type Read = { cite: string; url: string; note?: string };
export type StateRead = { state: State; table: Record<string, Read | null> };

export const STATE_READS: StateRead[] = [florida, california, texas, illinois, northCarolina, washington, colorado, georgia, arizona, virginia, newJersey, newYork, massachusetts, nevada, oregon, minnesota, maryland, pennsylvania, ohio, michigan, southCarolina, tennessee, indiana, missouri, wisconsin, alabama, louisiana, connecticut, delaware, vermont, hawaii, utah, districtOfColumbia, kansas, nebraska, newHampshire, idaho, montana, iowa, westVirginia, alaska, newMexico, rhodeIsland, maine, oklahoma, kentucky];

export const withStates = (levers: Lever[], reads: StateRead[] = STATE_READS): Lever[] => {
  const done = reads.filter((r) => Object.keys(r.table).length);
  return levers.map((l) => {
    if (l.holds === "anywhere") return l;
    const holds = { ...l.holds };
    for (const { state, table } of done) {
      const at = l.holds[state], checked = table[l.id];
      if (!at) continue;
      if (checked === null) delete holds[state];
      else holds[state] = checked ? { ...at, ...checked, read: true } : { ...at, read: false };
    }
    return { ...l, holds };
  });
};
