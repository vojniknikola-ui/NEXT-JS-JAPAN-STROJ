import { useCallback, useEffect, useRef, useState } from 'react';
import type { Draft } from '@/lib/intake/fields';
import { call, messageOf } from './api';

type List = { drafts: Draft[]; total: number; ai: boolean; google: boolean };
type Answer = { tag: string } & Partial<List>;

// Keeps the same drafts on every device. The server list is the truth, except for changes made here a moment ago.
export function useDrafts(active: boolean, onArrive: (drafts: Draft[]) => void) {
  const [list, setList] = useState<List>();
  const [offline, setOffline] = useState('');
  const memory = useRef({ tag: '', clock: 0, applied: 0, sending: 0, reading: false, changed: new Map<number, number>(), removed: new Set<number>(), seen: undefined as Set<number> | undefined });
  const arrive = useRef(onArrive);
  useEffect(() => { arrive.current = onArrive; }, [onArrive]);

  const put = useCallback((draft: Draft) => {
    const state = memory.current;
    state.changed.set(draft.id, ++state.clock);
    state.seen?.add(draft.id);
    setList(old => {
      if (!old) return old;
      const known = old.drafts.find(item => item.id === draft.id);
      if (known && known.rev > draft.rev) return old;
      return { ...old, total: old.total + (known ? 0 : 1), drafts: known ? old.drafts.map(item => item.id === draft.id ? draft : item) : [draft, ...old.drafts] };
    });
  }, []);

  const drop = useCallback((id: number) => {
    memory.current.removed.add(id);
    setList(old => old && { ...old, total: Math.max(0, old.total - 1), drafts: old.drafts.filter(item => item.id !== id) });
  }, []);

  const refresh = useCallback(async () => {
    const state = memory.current;
    // A draft that is being sent from here must not look like one from another device.
    if (state.sending) return;
    const started = ++state.clock;
    try {
      const answer = await call<Answer>(`?known=${state.tag}`);
      if (started < state.applied || state.sending) return;
      state.applied = started;
      setOffline('');
      if (!answer.drafts) return;
      state.tag = answer.tag;
      const incoming = answer.drafts.filter(draft => !state.removed.has(draft.id));
      state.reading = incoming.some(draft => draft.status === 'reading');
      const fresh = state.seen ? incoming.filter(draft => !state.seen!.has(draft.id) && draft.status !== 'added') : [];
      state.seen = new Set([...(state.seen ?? []), ...incoming.map(draft => draft.id)]);
      setList(old => {
        const mine = new Map(old?.drafts.map(draft => [draft.id, draft]));
        const kept = old?.drafts.filter(draft => (state.changed.get(draft.id) ?? 0) > started && !incoming.some(item => item.id === draft.id)) ?? [];
        return {
          total: answer.total! + kept.length, ai: answer.ai!, google: answer.google!,
          drafts: [...kept, ...incoming.map(draft => (mine.get(draft.id)?.rev ?? 0) > draft.rev ? mine.get(draft.id)! : draft)],
        };
      });
      if (fresh.length) arrive.current(fresh);
    } catch (error) { if (started >= state.applied) setOffline(messageOf(error)); }
  }, []);

  // Runs work that creates drafts, with the list on hold until their numbers are known.
  const sending = useCallback(async <T extends { ids: number[]; draft?: Draft }>(work: () => Promise<T>) => {
    const state = memory.current;
    state.sending++;
    try {
      const result = await work();
      result.ids.forEach(id => state.seen?.add(id));
      if (result.draft) put(result.draft);
      state.reading = true;
      return result;
    } finally { state.sending--; }
  }, [put]);

  useEffect(() => {
    let timer: number | undefined;
    let turn = 0;
    const tick = async () => {
      const mine = ++turn;
      window.clearTimeout(timer);
      if (document.hidden) return;
      await refresh();
      if (mine === turn) timer = window.setTimeout(tick, !active ? 20_000 : memory.current.reading ? 2500 : 5000);
    };
    const wake = () => void tick();
    wake();
    document.addEventListener('visibilitychange', wake);
    window.addEventListener('online', wake);
    return () => {
      turn = -1;
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', wake);
      window.removeEventListener('online', wake);
    };
  }, [active, refresh]);

  return { list, offline, put, drop, refresh, sending };
}
