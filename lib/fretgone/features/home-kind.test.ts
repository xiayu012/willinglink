import assert from "node:assert/strict";
import { openMeetingsLetter } from "@/workers/gmail/open-meetings.mjs";
import { homeKind, isBuyer, isRenter, lawFits, onlyTheirKind } from "./home-kind";

assert.equal(homeKind("We are a single family HOA in North Carolina"), "hoa");
assert.equal(homeKind("my condo board"), "condo");
assert.equal(homeKind("a planned community with houses in Texas"), "hoa");
assert.equal(homeKind("our board"), "");
assert.equal(homeKind("a new subdivision of houses in Indiana"), "hoa");
assert.equal(homeKind("a condo in a subdivision"), "condo");
assert.equal(homeKind("a tiny five-unit townhouse condominium in Miami Beach"), "condo");
assert.equal(homeKind("a townhouse development, run by a condominium association"), "condo");
assert.equal(homeKind("townhomes, and there are condos next door"), "");
assert.equal(homeKind("We are in Oregon, houses, not condos"), "hoa");
assert.equal(homeKind("It's not a townhome, it is a condo"), "condo");
assert.equal(homeKind("This is not a condo"), "");
assert.equal(homeKind("my house burned while I looked at a condo"), "condo");
const body = openMeetingsLetter({ state: "North Carolina", problems: ["closed"] });
assert.match(body, /Chapter 47F[\s\S]*Chapter 47C/);
assert.doesNotMatch(onlyTheirKind(body, "hoa"), /47C|condominium/i);
assert.doesNotMatch(onlyTheirKind(body, "condo"), /47F|If instead/);
assert.match(onlyTheirKind(body, "condo"), /Please send me/);
assert.equal(onlyTheirKind(body, ""), body);
const NC47F = "https://www.hopb.co/north-carolina-hoa-laws-planned-community-act-chapter-47f";
const NC47C = "https://www.hopb.co/north-carolina-hoa-laws-condominium-act-chapter-47c";
assert.ok(!lawFits(NC47F, "condo") && lawFits(NC47C, "condo"));
assert.ok(lawFits(NC47F, "hoa") && !lawFits(NC47C, "hoa"));
assert.ok(lawFits(NC47F, "") && lawFits(NC47C, undefined));
for (const both of ["https://www.hopb.co/nevada-uniform-common-interest-ownership-act-chapter-116", "https://www.hopb.co/california-davis-stirling-common-interest-development-act"]) assert.ok(lawFits(both, "condo") && lawFits(both, "hoa"));
assert.ok(!lawFits("https://www.hopb.co/illinois-common-interest-community-association-act-765-ilcs-160", "condo"));
assert.ok(lawFits("https://www.hopb.co/illinois-condominium-property-act-765-ilcs-605", "condo"));
const FL = "https://www.leg.state.fl.us/statutes/index.cfm?App_mode=Display_Statute&URL=0700-0799/";
for (const x of ["https://florida.public.law/statutes/fla._stat._720.303", "https://www.flsenate.gov/Laws/Statutes/2025/Chapter720/All", "https://flsenate.gov/Laws/Statutes/2026/0720.3035", `${FL}0720/0720.html`]) assert.ok(!lawFits(x, "condo") && lawFits(x, "hoa"), x);
for (const x of ["https://florida.public.law/statutes/fla._stat._718.111", "https://www.flsenate.gov/Laws/Statutes/2026/Chapter718/All", `${FL}0718/0718.html`]) assert.ok(lawFits(x, "condo") && !lawFits(x, "hoa"), x);
console.log("home kind ok");

// 租客（2026-12-23）
for (const x of ["My three roommates and I are renting a house in an HOA", "We rent a townhome in SoCal", "I'm a tenant in an HOA in Washington state", "I rent from a leasing company", "our landlord forwarded a fine", "我们是租客", "We are renting through a large home rental company", "I rent a condo in a building in Chicago", "Good neighborhood. We rent, and the HOA manages the pool", "The house belongs to an investor and we signed the lease in July"]) assert.equal(isRenter(x), true, x);
for (const x of ["I want to rent out my condo", "The HOA capped rentals and we are renting our house to a family; my tenant was refused", "I am the owner and I rent a parking space", "We rented the clubhouse for a party", "I own the house and my tenant parks on the street", "The renters next door are loud", "I rent a dumpster for my remodel", "My wife and I are renting our house and moving away", "We are renting the property out", "We rented our house for 9 years before we bought it", "I rented my condo and the tenants car does not fit"]) assert.equal(isRenter(x), false, x);

// 还没成交的买家（2026-12-23，1dvnhi5）
for (const x of ["I'm under contract to buy a condo in Colorado", "We made an offer on a townhome", "I am considering buying a condo with low reserves", "Can I get my earnest money back?", "we haven't closed yet"]) assert.ok(isBuyer(x), x);
for (const x of ["I'm selling my condo and am under contract; the buyer wants the budget", "We closed on the condo in May. Before buying we asked about reserves", "I own a unit and want to buy the one next door", "The board wants to buy a new roof", "I'm on the board, we made an offer to the contractor", "My reserves request was ignored"]) assert.ok(!isBuyer(x), x);
