export const CHRISTMAS_START=Date.parse('2026-12-25T00:00:00+02:00');
export const CHRISTMAS_END=Date.parse('2027-01-01T00:00:00+02:00');
export function isChristmasOfferActive(now=Date.now()){return now>=CHRISTMAS_START&&now<CHRISTMAS_END}
