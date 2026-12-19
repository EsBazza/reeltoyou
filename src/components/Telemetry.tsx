'use client';

import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/next';

/** Delete keys sit after the "#", so that part must never reach analytics. */
const withoutHash = <T extends { url: string }>(event: T): T => ({ ...event, url: event.url.split('#')[0] });

export default function Telemetry() {
  return (
    <>
      <Analytics beforeSend={withoutHash} />
      <SpeedInsights beforeSend={withoutHash} />
    </>
  );
}
