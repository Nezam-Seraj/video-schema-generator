import './style.css';

// ===== SVG Icons =====
const playIcon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="5 3 19 12 5 21 5 3"/></svg>`;

const copyIcon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`;

const checkIcon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`;

// ===== Render the App =====
const app = document.querySelector<HTMLDivElement>('#app')!;

app.innerHTML = `
  <header class="header">
    <div class="header__icon">${playIcon}</div>
    <h1 class="header__title">Video Schema Generator</h1>
    <p class="header__subtitle">Generate JSON-LD structured data for your videos. Paste your URLs and copy the markup.</p>
  </header>

  <main class="card">
    <form class="form" id="schemaForm">
      <div class="input-group">
        <label class="input-group__label" for="pageUrl">Page URL</label>
        <input
          class="input-group__input"
          type="url"
          id="pageUrl"
          placeholder="https://example.com/blog/my-video-post"
          required
          autocomplete="off"
        />
      </div>

      <div class="input-group">
        <label class="input-group__label" for="videoUrl">Video URL</label>
        <input
          class="input-group__input"
          type="url"
          id="videoUrl"
          placeholder="https://www.youtube.com/watch?v=dQw4w9WgXcQ"
          required
          autocomplete="off"
        />
      </div>

      <button class="btn-generate" type="submit">Generate Schema</button>
    </form>

    <div class="output" id="output" style="display: none;">
      <div class="output__header">
        <span class="output__title">Generated Schema</span>
        <button class="btn-copy" id="copyBtn" type="button">
          ${copyIcon}
          <span id="copyText">Copy</span>
        </button>
      </div>
      <div class="output__code">
        <pre id="codeOutput"></pre>
      </div>
    </div>
  </main>

  <footer class="footer">
    Paste inside a <code>&lt;script type="application/ld+json"&gt;</code> tag, then update the placeholder values.
  </footer>
`;

// ===== Elements =====
const form = document.getElementById('schemaForm') as HTMLFormElement;
const pageUrlInput = document.getElementById('pageUrl') as HTMLInputElement;
const videoUrlInput = document.getElementById('videoUrl') as HTMLInputElement;
const output = document.getElementById('output') as HTMLDivElement;
const codeOutput = document.getElementById('codeOutput') as HTMLPreElement;
const copyBtn = document.getElementById('copyBtn') as HTMLButtonElement;
const copyText = document.getElementById('copyText') as HTMLSpanElement;

let generatedSchema = '';

// ===== Helpers =====

/** Extract a YouTube video ID from a URL string */
function extractYouTubeId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=)([a-zA-Z0-9_-]{11})/,
    /(?:youtu\.be\/)([a-zA-Z0-9_-]{11})/,
    /(?:youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/,
    /(?:youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
  ];
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }
  return null;
}

/** Build the embed URL for supported providers, or return contentUrl */
function getEmbedUrl(videoUrl: string): string {
  const ytId = extractYouTubeId(videoUrl);
  if (ytId) return `https://www.youtube.com/embed/${ytId}`;
  // Vimeo
  const vimeoMatch = videoUrl.match(/vimeo\.com\/(\d+)/);
  if (vimeoMatch) return `https://player.vimeo.com/video/${vimeoMatch[1]}`;
  return videoUrl;
}

/** Get a thumbnail URL if possible */
function getThumbnailUrl(videoUrl: string): string {
  const ytId = extractYouTubeId(videoUrl);
  if (ytId) return `https://img.youtube.com/vi/${ytId}/maxresdefault.jpg`;
  return '';
}

/** Get the local timezone offset as ±HH:MM string */
function getTimezoneOffset(): string {
  const offset = new Date().getTimezoneOffset();
  const sign = offset <= 0 ? '+' : '-';
  const hours = String(Math.floor(Math.abs(offset) / 60)).padStart(2, '0');
  const minutes = String(Math.abs(offset) % 60).padStart(2, '0');
  return `${sign}${hours}:${minutes}`;
}

/** Generate the video schema JSON object */
function generateSchema(pageUrl: string, videoUrl: string): object {
  const embedUrl = getEmbedUrl(videoUrl);
  const thumbnailUrl = getThumbnailUrl(videoUrl);
  const now = new Date();
  const date = now.toISOString().split('T')[0];
  const uploadDate = `${date}T08:00:00${getTimezoneOffset()}`;

  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    '@id': `${pageUrl}#video`,
    name: 'Video Title',
    description: 'A detailed description of the dental video content. Include relevant keywords naturally.',
    thumbnailUrl: thumbnailUrl || 'https://example.com/thumbnail.jpg',
    uploadDate: uploadDate,
    duration: 'PT2M30S',
    contentUrl: videoUrl,
    embedUrl: embedUrl,
    url: pageUrl,
    inLanguage: 'en',
    publisher: {
      '@type': 'Organization',
      name: 'Your Dental Practice Name',
      url: 'https://example.com',
      logo: {
        '@type': 'ImageObject',
        url: 'https://example.com/logo.png',
      },
    },
    potentialAction: {
      '@type': 'WatchAction',
      target: videoUrl,
    },
  };

  return schema;
}

/** Syntax-highlighted JSON */
function highlightJSON(json: string): string {
  return json
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"([^"]+)"(?=\s*:)/g, '<span class="token-key">"$1"</span>')
    .replace(/:\s*"([^"]+)"/g, ': <span class="token-string">"$1"</span>')
    .replace(/[{}[\]]/g, '<span class="token-bracket">$&</span>')
    .replace(/,$/gm, '<span class="token-punctuation">,</span>');
}

// ===== Events =====

form.addEventListener('submit', (e) => {
  e.preventDefault();

  const pageUrl = pageUrlInput.value.trim();
  const videoUrl = videoUrlInput.value.trim();

  if (!pageUrl || !videoUrl) return;

  const schema = generateSchema(pageUrl, videoUrl);
  generatedSchema = JSON.stringify(schema, null, 2);

  codeOutput.innerHTML = highlightJSON(generatedSchema);
  output.style.display = '';

  // Reset copy button if it was in "copied" state
  copyBtn.classList.remove('btn-copy--copied');
  copyText.textContent = 'Copy';

  // Scroll output into view
  output.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
});

copyBtn.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(generatedSchema);
    copyBtn.innerHTML = `${checkIcon}<span id="copyText">Copied!</span>`;
    copyBtn.classList.add('btn-copy--copied');

    setTimeout(() => {
      copyBtn.innerHTML = `${copyIcon}<span id="copyText">Copy</span>`;
      copyBtn.classList.remove('btn-copy--copied');
    }, 2000);
  } catch {
    // Fallback for older browsers
    const textarea = document.createElement('textarea');
    textarea.value = generatedSchema;
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);

    copyBtn.innerHTML = `${checkIcon}<span id="copyText">Copied!</span>`;
    copyBtn.classList.add('btn-copy--copied');

    setTimeout(() => {
      copyBtn.innerHTML = `${copyIcon}<span id="copyText">Copy</span>`;
      copyBtn.classList.remove('btn-copy--copied');
    }, 2000);
  }
});
