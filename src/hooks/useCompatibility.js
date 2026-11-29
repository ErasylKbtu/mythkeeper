import { useMemo } from 'react';
import { checkCompatibility } from '../domain/compatibility.js';
import { useSanctuary } from './useSanctuary.js';

/**
 * Live compatibility report for settling `creature` into each of the user's enclosures.
 * Recomputed only when the creature, enclosures, residents or coins change (useMemo).
 *
 * @returns {{ options: Array<{ enclosure, report }>, best: string | null }}
 *   options are sorted: enclosures where settling is possible first, by predicted comfort;
 *   `best` is the id of the most comfortable allowed enclosure.
 */
export function useCompatibility(creature) {
  const { enclosures, residents, profile } = useSanctuary();
  const coins = profile?.coins ?? 0;

  return useMemo(() => {
    if (!creature) return { options: [], best: null };
    const options = enclosures
      .map((enclosure) => ({ enclosure, report: checkCompatibility(creature, enclosure, { residents, coins }) }))
      .sort((a, b) => (Number(b.report.canSettle) - Number(a.report.canSettle))
        || (b.report.predictedComfort - a.report.predictedComfort));
    const best = options.find((option) => option.report.canSettle)?.enclosure.id ?? null;
    return { options, best };
  }, [creature, enclosures, residents, coins]);
}
