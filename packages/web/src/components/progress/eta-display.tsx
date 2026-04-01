"use client";

/** Running elapsed timer that updates every second. */

import { useState, useEffect } from "react";

interface EtaDisplayProps {
  startedAt: string;
}

function formatElapsed(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${minutes}m ${remainingSeconds}s`;
}

export function EtaDisplay({ startedAt }: EtaDisplayProps) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const start = new Date(startedAt).getTime();
    const tick = () => setElapsed(Date.now() - start);
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [startedAt]);

  return (
    <p className="text-xs text-muted-foreground text-center">
      Running for {formatElapsed(elapsed)}
    </p>
  );
}
