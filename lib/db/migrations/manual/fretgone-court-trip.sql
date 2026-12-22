-- 当场查到的法院递交办法（2026-12-22，workers/gmail/court-trip.mjs）。只有州名、地名和法院官网上的公开信息，不含任何用户信息。
create table if not exists fretgone.court_trip (
  state text not null,
  place text not null,
  items jsonb not null,
  checked_on date not null,
  primary key (state, place)
);
