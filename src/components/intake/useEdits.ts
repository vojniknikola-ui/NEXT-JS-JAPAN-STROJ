import { useCallback, useEffect, useRef, useState } from 'react';
import type { Draft, Fields } from '@/lib/intake/fields';
import { call, json, messageOf, RequestError } from './api';

type Edits = { fields: Fields; chosen?: number[] };
const none: Edits = { fields: {} };
const isEmpty = (edits: Edits) => !edits.chosen && !Object.keys(edits.fields).length;
const without = (all: Edits, sent: Edits): Edits => ({
  fields: Object.fromEntries(Object.entries(all.fields).filter(([key, value]) => sent.fields[key as keyof Fields] !== value || !(key in sent.fields))),
  ...(all.chosen !== sent.chosen && { chosen: all.chosen }),
});

// Saves changes shortly after typing stops, one request at a time so an older value can never win.
export function useEdits(id: number, put: (draft: Draft) => void, onGone: () => void) {
  const [edits, setEdits] = useState(none);
  const [error, setError] = useState('');
  const waiting = useRef(none);
  const active = useRef<Promise<boolean> | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const retry = useRef(() => {});
  const parent = useRef({ put, onGone });
  useEffect(() => { parent.current = { put, onGone }; }, [put, onGone]);

  const save = useCallback((sent: Edits) => active.current ??= call<{ draft: Draft }>(`/${id}`, json('PATCH', sent)).then(({ draft }) => {
    parent.current.put(draft);
    waiting.current = without(waiting.current, sent);
    setEdits(waiting.current);
    setError('');
    return true;
  }, problem => {
    const status = problem instanceof RequestError ? problem.status : 0;
    if (status === 404) { waiting.current = none; parent.current.onGone(); return false; }
    setError(messageOf(problem));
    if (status === 0 || status >= 500) timer.current = window.setTimeout(() => retry.current(), 4000);
    return false;
  }).finally(() => { active.current = null; }), [id]);

  // True when everything typed so far is on the server.
  const flush = useCallback(async () => {
    window.clearTimeout(timer.current);
    if (active.current) await active.current;
    while (!isEmpty(waiting.current)) if (!(await save(waiting.current))) return false;
    return true;
  }, [save]);
  useEffect(() => { retry.current = () => void flush(); }, [flush]);

  const change = useCallback((next: Partial<Edits>, delay = 700) => {
    waiting.current = { ...waiting.current, ...next, fields: { ...waiting.current.fields, ...next.fields } };
    setEdits(waiting.current);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => void flush(), delay);
  }, [flush]);

  // A phone can close the page right after it is hidden, so what is not saved yet goes out at once.
  useEffect(() => {
    const leave = () => {
      if (document.hidden && !isEmpty(waiting.current)) void call(`/${id}`, { ...json('PATCH', waiting.current), keepalive: true }).catch(() => undefined);
    };
    document.addEventListener('visibilitychange', leave);
    return () => { document.removeEventListener('visibilitychange', leave); void flush(); };
  }, [id, flush]);

  return { edits, error, change, flush, saving: !isEmpty(edits) };
}
