// Based on the approach in webosbrew/youtube-webos#472.
type JsonObject = Record<string, unknown>;

const HUNGARIAN_LABEL = 'Magyar (automatikus fordítás)';

function isObject(value: unknown): value is JsonObject {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isHungarian(value: unknown): value is string {
  return typeof value === 'string' && /^hu(?:-|$)/i.test(value);
}

function translatedUrl(value: unknown, target: string): string | null {
  if (typeof value !== 'string' || !value) return null;

  try {
    const url = new URL(value, 'https://www.youtube.com');
    if (
      url.protocol !== 'https:' ||
      (url.hostname !== 'youtube.com' &&
        !url.hostname.endsWith('.youtube.com')) ||
      url.pathname !== '/api/timedtext' ||
      url.username ||
      url.password
    )
      return null;

    const targets = url.searchParams.getAll('tlang');
    if (targets.length === 1 && targets[0] === target) return url.href;
    if (url.searchParams.get('sparams')?.split(',').includes('tlang'))
      return null;

    // Updating URL.searchParams would serialize the entire signed query again.
    const query = url.search
      ? url.search
          .slice(1)
          .split('&')
          .filter((part) => !new URLSearchParams(part).has('tlang'))
      : [];
    url.search = [...query, `tlang=${encodeURIComponent(target)}`].join('&');
    return url.href;
  } catch {
    return null;
  }
}

function translateTracklist(renderer: JsonObject): JsonObject | null {
  const captionTracks = renderer.captionTracks;
  if (!Array.isArray(captionTracks)) return null;
  const tracks: unknown[] = captionTracks;
  if (
    tracks.length === 0 ||
    tracks.some((track) => isObject(track) && isHungarian(track.languageCode))
  )
    return null;

  const audioTracks = Array.isArray(renderer.audioTracks)
    ? renderer.audioTracks
    : null;
  const defaultAudioIndex = Number.isInteger(renderer.defaultAudioTrackIndex)
    ? (renderer.defaultAudioTrackIndex as number)
    : 0;
  const defaultAudio = audioTracks?.[defaultAudioIndex];
  const preferredIndices =
    isObject(defaultAudio) && Array.isArray(defaultAudio.captionTrackIndices)
      ? defaultAudio.captionTrackIndices
      : [];

  const languages = renderer.translationLanguages;
  const advertised = Array.isArray(languages)
    ? languages.find((lang) => isObject(lang) && isHungarian(lang.languageCode))
    : undefined;
  const target: string = advertised?.languageCode ?? 'hu';

  function findSource(
    indices: unknown[],
    preferManual: boolean,
    alternateLanguage?: string
  ) {
    for (const index of indices) {
      if (typeof index !== 'number' || !Number.isInteger(index)) continue;
      const track = tracks[index];
      if (
        !isObject(track) ||
        typeof track.languageCode !== 'string' ||
        !track.languageCode ||
        (alternateLanguage && track.languageCode !== alternateLanguage) ||
        track.isTranslatable === false ||
        (preferManual && track.kind === 'asr')
      )
        continue;

      // Do not offer a source excluded from every audio track's caption menu.
      if (
        audioTracks?.length &&
        !audioTracks.some(
          (audio) =>
            isObject(audio) &&
            Array.isArray(audio.captionTrackIndices) &&
            audio.captionTrackIndices.includes(index)
        )
      )
        continue;

      const baseUrl = translatedUrl(track.baseUrl, target);
      if (!baseUrl) continue;
      const variant = new URL(baseUrl).searchParams.get('variant');
      if (
        alternateLanguage &&
        (variant === 'unified' || variant === 'timing-optimized')
      )
        continue;
      return { track, index, baseUrl, variant, language: track.languageCode };
    }
    return null;
  }

  function findPreferredSource(indices: unknown[]) {
    const source = findSource(indices, true) ?? findSource(indices, false);
    if (!source || source.variant !== 'unified') return source;

    // Prefer a separate track the player advertised in the same language.
    // Keep the advertised variant when it is the only eligible source.
    return (
      findSource(indices, true, source.language) ??
      findSource(indices, false, source.language) ??
      source
    );
  }

  const source =
    findPreferredSource(preferredIndices) ??
    findPreferredSource(tracks.map((_track, index) => index));
  const availableTracks = tracks.flatMap((track) => {
    if (!isObject(track)) return [];
    const fields = captionRequestFields(track.baseUrl);
    return fields
      ? [{ ...fields, translatable: track.isTranslatable !== false }]
      : [];
  });
  if (availableTracks.length) {
    console.info(
      '[HU-diag] tracks ' +
        JSON.stringify({
          availableTracks,
          selected: captionRequestFields(source?.baseUrl),
          advertisedHungarian: advertised?.languageCode ?? null
        })
    );
  }
  if (!source) return null;

  // Only copy caption metadata for the target language. In particular, an
  // Arabic source's rtl flag or an ASR source's kind must not label this track.
  const name =
    isObject(source.track.name) && Array.isArray(source.track.name.runs)
      ? { runs: [{ text: HUNGARIAN_LABEL }] }
      : { simpleText: HUNGARIAN_LABEL };
  const result: JsonObject = {
    ...renderer,
    captionTracks: [
      ...tracks,
      {
        baseUrl: source.baseUrl,
        name,
        vssId: `.${target}`,
        languageCode: target,
        isTranslatable: true,
        trackName: HUNGARIAN_LABEL
      }
    ]
  };

  if (audioTracks) {
    result.audioTracks = audioTracks.map((audio) =>
      isObject(audio) &&
      Array.isArray(audio.captionTrackIndices) &&
      audio.captionTrackIndices.includes(source.index)
        ? {
            ...audio,
            captionTrackIndices: [
              audio.captionTrackIndices[0],
              tracks.length,
              ...audio.captionTrackIndices.slice(1)
            ]
          }
        : audio
    );
  }

  // Match the native menu's language-name representation.
  if (Array.isArray(languages) && !advertised) {
    const usesRuns = languages.some(
      (lang) =>
        isObject(lang) &&
        isObject(lang.languageName) &&
        Array.isArray(lang.languageName.runs)
    );
    result.translationLanguages = [
      ...languages,
      {
        languageCode: target,
        languageName: usesRuns
          ? { runs: [{ text: 'Magyar' }] }
          : { simpleText: 'Magyar' }
      }
    ];
  }

  return result;
}

const comparisonVideo = 'GhzDGMpBBwA';

export function captionRequestFields(value: unknown) {
  if (typeof value !== 'string') return null;
  try {
    const url = new URL(value, 'https://www.youtube.com');
    const params = url.searchParams;
    if (
      url.pathname !== '/api/timedtext' ||
      params.get('v') !== comparisonVideo
    )
      return null;

    return {
      lang: params.get('lang'),
      tlang: params.get('tlang'),
      kind: params.get('kind'),
      variant: params.get('variant'),
      fmt: params.get('fmt'),
      sq: params.get('sq')
    };
  } catch {
    return null;
  }
}

function translatePlayerResponse(response: JsonObject): JsonObject {
  const captions = response.captions;
  if (!isObject(captions)) return response;
  const renderer = captions.playerCaptionsTracklistRenderer;
  if (!isObject(renderer)) return response;
  const translated = translateTracklist(renderer);
  if (!translated) return response;

  return {
    ...response,
    captions: { ...captions, playerCaptionsTracklistRenderer: translated }
  };
}

export function addHungarianSubtitles(value: unknown): unknown {
  if (!isObject(value)) return value;
  let result = translatePlayerResponse(value);
  // Also handle responses that wrap an already parsed playerResponse object.
  if (isObject(value.playerResponse)) {
    const playerResponse = translatePlayerResponse(value.playerResponse);
    if (playerResponse !== value.playerResponse)
      result = { ...result, playerResponse };
  }
  return result;
}

export function createCaptionParser(
  originalParse: typeof JSON.parse,
  isEnabled: () => boolean
): typeof JSON.parse {
  return function (this: unknown, ...args: Parameters<typeof JSON.parse>) {
    // Keep parse errors, revivers and any previously installed hook intact.
    const result = originalParse.apply(this, args);
    try {
      if (!isEnabled()) return result;
      const translated = addHungarianSubtitles(result);
      if (translated !== result)
        console.info('[subtitles] Added Hungarian auto-translation option');
      return translated;
    } catch {
      // Do not log caption URLs: they can contain signatures and session tokens.
      console.warn(
        '[subtitles] Keeping original captions after processing error'
      );
      return result;
    }
  };
}
