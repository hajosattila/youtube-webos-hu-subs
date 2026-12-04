const RETRY_DELAY = 1500;
const REQUEST_TIMEOUT = 5000;

function isHungarianCaption(resource: string) {
  try {
    const url = new URL(resource, 'https://www.youtube.com');
    return (
      url.protocol === 'https:' &&
      (url.hostname === 'youtube.com' ||
        url.hostname.endsWith('.youtube.com')) &&
      !url.username &&
      !url.password &&
      url.pathname === '/api/timedtext' &&
      Boolean(url.searchParams.get('v')) &&
      /^hu(?:-|$)/i.test(url.searchParams.get('tlang') ?? '')
    );
  } catch {
    return false;
  }
}

async function retryCaption(
  retryAfter: string | null,
  request: (signal?: AbortSignal) => Promise<Response>,
  cancel?: AbortSignal | null
) {
  // Leave longer cooldowns to YouTube rather than holding the player's request.
  if (retryAfter) {
    const delay = /^\d+$/.test(retryAfter)
      ? Number(retryAfter) * 1000
      : Date.parse(retryAfter) - Date.now();
    if (delay > RETRY_DELAY) return null;
  }

  if (cancel?.aborted) return null;
  const controller =
    typeof AbortController === 'function' ? new AbortController() : null;
  let delayTimer: ReturnType<typeof setTimeout> | undefined;
  let timeout: ReturnType<typeof setTimeout> | undefined;
  let stop: (() => void) | undefined;

  try {
    return await Promise.race([
      new Promise<null>((resolve) => {
        stop = () => {
          resolve(null);
          controller?.abort();
        };
        cancel?.addEventListener('abort', stop);
        timeout = setTimeout(stop, RETRY_DELAY + REQUEST_TIMEOUT);
      }),
      (async () => {
        await new Promise<void>((resolve) => {
          delayTimer = setTimeout(resolve, RETRY_DELAY);
        });
        if (cancel?.aborted || controller?.signal.aborted) return null;
        const response = await request(controller?.signal);
        if (!response.ok) return null;
        const body = await response.clone().text();
        if (!body.trim() || /<(?:!DOCTYPE\s+html|html)\b/i.test(body))
          return null;
        return { response, body };
      })()
    ]);
  } catch {
    return null;
  } finally {
    clearTimeout(delayTimer);
    clearTimeout(timeout);
    if (stop) cancel?.removeEventListener('abort', stop);
  }
}

export function installCaptionRetry(
  transport: Pick<Window, 'fetch'> & { XMLHttpRequest: typeof XMLHttpRequest }
) {
  const originalFetch = transport.fetch.bind(transport);

  // On older webOS, whatwg-fetch sends its requests through XMLHttpRequest.
  // Each request must go through at most one recovery handler.
  const fetchRequests = new Map<string, number>();
  async function fetchWithoutXhr(
    resource: RequestInfo | URL,
    init?: RequestInit
  ) {
    const url = resource instanceof Request ? resource.url : String(resource);
    fetchRequests.set(url, (fetchRequests.get(url) ?? 0) + 1);
    try {
      return await originalFetch(resource, init);
    } finally {
      const pending = (fetchRequests.get(url) ?? 1) - 1;
      if (pending) fetchRequests.set(url, pending);
      else fetchRequests.delete(url);
    }
  }

  transport.fetch = async (resource, init) => {
    const request = resource instanceof Request ? resource : null;
    const url = request?.url ?? String(resource);
    const method = init?.method ?? request?.method ?? 'GET';
    if (method.toUpperCase() !== 'GET') return originalFetch(resource, init);
    if (!isHungarianCaption(url)) return originalFetch(resource, init);
    const response = await fetchWithoutXhr(resource, init);
    if (response.status !== 429) return response;

    const retry = await retryCaption(
      response.headers.get('retry-after'),
      (signal) =>
        fetchWithoutXhr(resource, {
          ...init,
          cache: 'reload',
          ...(signal && { signal })
        }),
      init?.signal ?? request?.signal
    );
    return retry?.response ?? response;
  };

  const NativeXHR = transport.XMLHttpRequest;
  const xhrPrototype = NativeXHR.prototype;
  const originalOpen = xhrPrototype.open;
  const originalAbort = xhrPrototype.abort;
  const originalSetRequestHeader = xhrPrototype.setRequestHeader;
  const requestHeadersByXHR = new WeakMap<XMLHttpRequest, Headers>();
  xhrPrototype.setRequestHeader = function (name, value) {
    originalSetRequestHeader.call(this, name, value);
    requestHeadersByXHR.get(this)?.append(name, value);
  };
  const eventTypes = ['readystatechange', 'load', 'loadend'];
  const active = new WeakMap<
    XMLHttpRequest,
    {
      reset: () => void;
      onComplete: (event: Event) => void;
    }
  >();

  function CaptionXHR() {
    const xhr = new NativeXHR();
    // At the event target, listener registration order takes precedence.
    // Install before YouTube has attached its completion handlers.
    for (const type of eventTypes)
      xhr.addEventListener(
        type,
        (event) => active.get(xhr)?.onComplete(event),
        true
      );
    return xhr;
  }
  CaptionXHR.prototype = xhrPrototype;
  Object.setPrototypeOf(CaptionXHR, NativeXHR);
  transport.XMLHttpRequest = CaptionXHR as unknown as typeof XMLHttpRequest;

  xhrPrototype.abort = function (this: XMLHttpRequest) {
    active.get(this)?.reset();
    return originalAbort.call(this);
  };
  xhrPrototype.open = function (
    this: XMLHttpRequest,
    ...args: [
      method: string,
      url: string | URL,
      async?: boolean,
      username?: string | null,
      password?: string | null
    ]
  ) {
    active.get(this)?.reset();
    requestHeadersByXHR.delete(this);
    const [method, url, async = true, username, password] = args;
    const resource = String(url);
    const observe =
      async &&
      !username &&
      !password &&
      method.toUpperCase() === 'GET' &&
      !fetchRequests.has(resource);
    if (observe && isHungarianCaption(resource)) {
      const xhr = this;
      const requestHeaders = new Headers();
      requestHeadersByXHR.set(xhr, requestHeaders);
      let delaying = false;
      let listening = true;
      const controller =
        typeof AbortController === 'function' ? new AbortController() : null;
      const overrides: string[] = [];
      const replace = (property: string, value: unknown) => {
        Object.defineProperty(xhr, property, { configurable: true, value });
        overrides.push(property);
      };
      const restore = () => {
        for (const name of overrides) Reflect.deleteProperty(xhr, name);
        overrides.length = 0;
      };
      const reset = () => {
        controller?.abort();
        restore();
        active.delete(xhr);
      };

      function onComplete(event: Event) {
        if (!listening) return;
        if (delaying) {
          event.stopImmediatePropagation();
          return;
        }
        if (event.type !== 'readystatechange' || xhr.readyState !== 4) return;
        if (
          xhr.status !== 429 ||
          !['', 'text', 'json', 'document'].includes(xhr.responseType)
        ) {
          reset();
          return;
        }

        const responseType = xhr.responseType;
        const isXml =
          responseType === 'document' ||
          (responseType === '' && xhr.responseXML !== null);
        delaying = true;
        event.stopImmediatePropagation();
        void retryCaption(
          xhr.getResponseHeader('retry-after'),
          (signal) =>
            fetchWithoutXhr(resource, {
              cache: 'reload',
              credentials: xhr.withCredentials ? 'include' : 'same-origin',
              headers: requestHeaders,
              ...(signal && { signal })
            }),
          controller?.signal
        ).then((result) => {
          if (active.get(xhr)?.reset !== reset) return;
          if (xhr.readyState !== 4) {
            reset();
            return;
          }
          listening = false;
          if (result) {
            try {
              const xml =
                (isXml || responseType === '') &&
                result.body.trim().startsWith('<')
                  ? new DOMParser().parseFromString(result.body, 'text/xml')
                  : null;
              const response =
                responseType === 'json'
                  ? JSON.parse(result.body)
                  : responseType === 'document'
                    ? xml
                    : result.body;
              replace('response', response);
              if (responseType === '' || responseType === 'text')
                replace('responseText', result.body);
              if (xml) replace('responseXML', xml);
              replace('status', result.response.status);
              replace('statusText', result.response.statusText);
              replace('getResponseHeader', (name: string) =>
                result.response.headers.get(name)
              );
              replace('getAllResponseHeaders', () =>
                Array.from(
                  result.response.headers,
                  ([name, value]) => `${name}: ${value}\r\n`
                ).join('')
              );
            } catch {
              restore();
            }
          }
          xhr.dispatchEvent(new Event('readystatechange'));
          if (active.get(xhr)?.reset !== reset || xhr.readyState !== 4) return;
          xhr.dispatchEvent(new ProgressEvent('load'));
          if (active.get(xhr)?.reset === reset && xhr.readyState === 4)
            xhr.dispatchEvent(new ProgressEvent('loadend'));
        });
      }

      active.set(xhr, { reset, onComplete });
    }
    try {
      // Preserve the original argument count for XMLHttpRequest.open.
      Reflect.apply(originalOpen, this, args);
    } catch (error) {
      active.get(this)?.reset();
      throw error;
    }
  };
}
