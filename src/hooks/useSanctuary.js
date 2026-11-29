import { useCallback, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  createEnclosure,
  deleteEnclosure,
  moveResident,
  releaseResident,
  renameResident,
  selectActiveResidents,
  selectResidentsByEnclosure,
  selectSanctuary,
  settleCreature,
  simulateDay,
  updateEnclosure,
} from '../features/sanctuary/sanctuarySlice.js';
import { dailyCosts } from '../domain/economy.js';

/**
 * Business-logic hook for the sanctuary: its data, derived numbers and the actions
 * that change it. Pages use this instead of talking to Redux or Firestore directly.
 * Actions return promises that reject with a readable message.
 */
export function useSanctuary() {
  const dispatch = useDispatch();
  const { status, error, profile, enclosures, residents, journal } = useSelector(selectSanctuary);
  const activeResidents = useSelector(selectActiveResidents);
  const residentsByEnclosure = useSelector(selectResidentsByEnclosure);

  const costs = useMemo(() => dailyCosts(enclosures, activeResidents), [enclosures, activeResidents]);

  const run = useCallback((thunk) => dispatch(thunk).unwrap(), [dispatch]);

  const addEnclosure = useCallback((values) => run(createEnclosure(values)), [run]);
  const saveEnclosure = useCallback((id, values) => run(updateEnclosure({ id, values })), [run]);
  const removeEnclosure = useCallback((enclosure) => run(deleteEnclosure({ enclosure })), [run]);

  const settle = useCallback((creature, enclosureId, nickname) => run(settleCreature({ creature, enclosureId, nickname })), [run]);
  const liveDay = useCallback(() => run(simulateDay()), [run]);
  const release = useCallback((resident) => run(releaseResident({ resident })), [run]);
  const move = useCallback((resident, enclosure) => run(moveResident({ resident, enclosureId: enclosure.id, enclosureName: enclosure.name })), [run]);
  const rename = useCallback((resident, nickname) => run(renameResident({ resident, nickname })), [run]);

  return {
    status,
    error,
    isReady: status === 'ready',
    profile,
    enclosures,
    residents,
    activeResidents,
    residentsByEnclosure,
    journal,
    costs,
    addEnclosure,
    saveEnclosure,
    removeEnclosure,
    settle,
    liveDay,
    release,
    move,
    rename,
  };
}
