import { captionRequestFields, createCaptionParser } from './subtitle-tracks';

// Chain the adblock parser rather than replacing its behavior.
JSON.parse = createCaptionParser(JSON.parse, () => true);

if (
  typeof PerformanceObserver === 'function' &&
  PerformanceObserver.supportedEntryTypes?.includes('resource')
) {
  const observer = new PerformanceObserver((list) => {
    for (const entry of list.getEntries() as PerformanceResourceTiming[]) {
      const fields = captionRequestFields(entry.name);
      if (fields)
        console.info(
          '[HU-diag] request ' +
            JSON.stringify({ ...fields, status: entry.responseStatus || null })
        );
    }
  });
  observer.observe({ entryTypes: ['resource'] });
}
