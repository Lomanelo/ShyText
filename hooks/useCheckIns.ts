import { useEffect, useState } from 'react';
import { CheckIn } from '../types/venue';
import { listenCheckIns } from '../services/venues';

export function useCheckIns(venueId?: string) {
  const [result, setResult] = useState<{ venueId: string; people: CheckIn[] | null }>();
  const [attempt, setAttempt] = useState(0);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    setResult(undefined);
    if (!venueId) return;
    return listenCheckIns(venueId, (people) => setResult({ venueId, people }));
  }, [venueId, attempt]);

  const current = venueId && result?.venueId === venueId ? result : undefined;
  return {
    people: current?.people?.filter((item) => item.expiresAt > now) ?? [],
    loading: !!venueId && !current,
    failed: current?.people === null,
    retry: () => setAttempt((value) => value + 1),
  };
}
