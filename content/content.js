(() => {
  let tags = [];
  let activeTag = '';
  let loading = false;
  let loadId = 0; // increments on each new load to cancel old ones

  const STYLE_ID = 'ytf-styles';

  // ===== INJECT STYLES =====
  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const s = document.createElement('style');
    s.id = STYLE_ID;
    s.textContent = `
      /* Hide YouTube's original chip bar completely */
      ytd-feed-filter-chip-bar-renderer {
        display: none !important;
      }

      /* Our custom chip bar */
      #ytf-chip-bar {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 12px 24px;
        overflow-x: auto;
        scrollbar-width: none;
        background: var(--yt-spec-base-background, #0f0f0f);
        position: sticky;
        top: 56px;
        z-index: 500;
        border-bottom: 1px solid rgba(255,255,255,0.1);
      }
      #ytf-chip-bar::-webkit-scrollbar { display: none; }

      .ytf-chip {
        display: inline-flex;
        align-items: center;
        padding: 8px 16px;
        border-radius: 8px;
        font-size: 14px;
        font-weight: 500;
        font-family: 'Roboto', Arial, sans-serif;
        cursor: pointer;
        white-space: nowrap;
        border: none;
        outline: none;
        background: rgba(255,255,255,0.1);
        color: #f1f1f1;
        transition: all 0.15s ease;
        flex-shrink: 0;
        height: 32px;
      }
      .ytf-chip:hover { background: rgba(255,255,255,0.2); }
      .ytf-chip.active { background: #f1f1f1; color: #0f0f0f; }
      .ytf-chip.active:hover { background: #d9d9d9; }

      /* Hide ads */
      ytd-ad-slot-renderer,
      ytd-promoted-sparkles-web-renderer,
      ytd-display-ad-renderer,
      ytd-in-feed-ad-layout-renderer {
        display: none !important;
      }

      /* Custom video grid */
      #ytf-video-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(310px, 1fr));
        gap: 16px;
        padding: 16px 24px;
        max-width: 100%;
      }

      .ytf-video-card {
        cursor: pointer;
        border-radius: 12px;
        overflow: hidden;
        transition: transform 0.15s;
      }
      .ytf-video-card:hover { transform: scale(1.02); }

      .ytf-thumb-wrap {
        position: relative;
        width: 100%;
        aspect-ratio: 16/9;
        background: #1a1a1a;
        border-radius: 12px;
        overflow: hidden;
      }
      .ytf-thumb-wrap img {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
      .ytf-duration {
        position: absolute;
        bottom: 6px;
        right: 6px;
        background: rgba(0,0,0,0.8);
        color: #fff;
        font-size: 12px;
        font-weight: 500;
        padding: 2px 6px;
        border-radius: 4px;
        font-family: 'Roboto', Arial, sans-serif;
      }

      .ytf-video-info {
        display: flex;
        gap: 12px;
        padding: 12px 4px;
      }
      .ytf-channel-avatar {
        width: 36px;
        height: 36px;
        border-radius: 50%;
        flex-shrink: 0;
        background: #333;
      }
      .ytf-text-wrap { flex: 1; min-width: 0; }

      .ytf-video-title {
        font-size: 14px;
        font-weight: 500;
        color: #f1f1f1;
        line-height: 1.4;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
        font-family: 'Roboto', Arial, sans-serif;
        margin-bottom: 4px;
      }
      .ytf-video-meta {
        font-size: 12px;
        color: #aaa;
        font-family: 'Roboto', Arial, sans-serif;
        line-height: 1.4;
      }
      .ytf-video-meta span { display: block; }

      /* Loading overlay */
      .ytf-loading {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        padding: 80px 24px;
        gap: 24px;
      }
      .ytf-loader-bar-wrap {
        width: 300px;
        max-width: 80%;
        height: 4px;
        background: rgba(255,255,255,0.08);
        border-radius: 4px;
        overflow: hidden;
      }
      .ytf-loader-bar {
        height: 100%;
        width: 0%;
        background: linear-gradient(90deg, #ff4444, #ff6b6b, #ff4444);
        background-size: 200% 100%;
        border-radius: 4px;
        animation: ytf-bar-glow 1.5s ease-in-out infinite;
        transition: width 0.4s ease;
      }
      @keyframes ytf-bar-glow {
        0%, 100% { background-position: 0% 0; }
        50% { background-position: 100% 0; }
      }
      .ytf-loader-text {
        color: #aaa;
        font-size: 14px;
        font-family: 'Roboto', Arial, sans-serif;
      }
      .ytf-loader-count {
        color: #f1f1f1;
        font-size: 28px;
        font-weight: 700;
        font-family: 'Roboto', Arial, sans-serif;
      }
      .ytf-loader-tag {
        color: #ff6b6b;
        font-size: 16px;
        font-family: 'Roboto', Arial, sans-serif;
      }
    `;
    document.head.appendChild(s);
  }

  // ===== LOAD TAGS =====
  function loadTags(forceRefresh) {
    chrome.storage.sync.get(['tags', 'activeTag'], (data) => {
      tags = data.tags || [];
      activeTag = data.activeTag || '';
      if (tags.length > 0) {
        injectStyles();
        tryInjectChips();
        // If there's an active tag and we're on homepage, load its content
        if (activeTag && isHomePage()) {
          loadTagContent(activeTag, forceRefresh);
        }
      }
    });
  }

  function isHomePage() {
    return location.pathname === '/' || location.pathname.startsWith('/feed');
  }

  // ===== CREATE CHIP BUTTON =====
  function createChip(label, isActive, onClick) {
    const chip = document.createElement('button');
    chip.className = 'ytf-chip' + (isActive ? ' active' : '');
    chip.textContent = label;
    chip.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      onClick();
    });
    return chip;
  }

  // ===== SELECT TAG =====
  function selectTag(tag) {
    activeTag = tag;
    chrome.storage.sync.set({ activeTag: tag });

    // Cancel any in-progress load
    loadId++;
    loading = false;

    // Update chip highlights
    document.querySelectorAll('.ytf-chip').forEach(c => c.classList.remove('active'));
    document.querySelectorAll('.ytf-chip').forEach(c => {
      if ((tag === '' && c.textContent === 'All') || c.textContent === tag) {
        c.classList.add('active');
      }
    });

    if (tag) {
      // INSTANTLY show loading animation
      removeCustomGrid();
      removeLoading();
      hideOriginalContent();
      showLoading();
      updateLoadingProgress(0, TARGET_VIDEOS, tag);

      // Start fetching in background
      loadTagContent(tag, true);
    } else {
      // "All" clicked - remove custom grid and show original content
      removeCustomGrid();
      removeLoading();
      showOriginalContent();
    }
  }

  // ===== TRY INJECT CHIPS =====
  function tryInjectChips() {
    if (tags.length === 0) return;

    // Remove old chip bar if exists
    const old = document.getElementById('ytf-chip-bar');
    if (old) old.remove();

    // Find where to place our chip bar - right before the main content
    const anchor =
      document.querySelector('ytd-browse[page-subtype="home"] ytd-rich-grid-renderer') ||
      document.querySelector('ytd-browse #primary') ||
      document.querySelector('ytd-rich-grid-renderer') ||
      document.querySelector('#primary');

    if (!anchor) {
      setTimeout(tryInjectChips, 500);
      return;
    }

    // Create our own chip bar
    const bar = document.createElement('div');
    bar.id = 'ytf-chip-bar';

    // "All" chip
    bar.appendChild(createChip('All', !activeTag, () => selectTag('')));

    // Tag chips
    tags.forEach(tag => {
      bar.appendChild(createChip(tag, activeTag === tag, () => selectTag(tag)));
    });

    // Insert before the content
    anchor.parentNode.insertBefore(bar, anchor);
  }

  // ===== VIDEO CACHE (chrome.storage.local - no size issues) =====
  const CACHE_KEY = 'ytf_cache_';
  const CACHE_TTL = 30 * 60 * 1000; // 30 minutes

  function getCachedVideos(tag) {
    return new Promise(resolve => {
      chrome.storage.local.get([CACHE_KEY + tag], (data) => {
        const cached = data[CACHE_KEY + tag];
        if (!cached || Date.now() - cached.time > CACHE_TTL) {
          resolve(null);
          return;
        }
        resolve(cached.videos);
      });
    });
  }

  function setCachedVideos(tag, videos) {
    // Store only essential fields to save space
    const slim = videos.map(v => ({
      videoId: v.videoId,
      title: v.title,
      thumbnail: v.thumbnail,
      channelName: v.channelName,
      channelAvatar: v.channelAvatar,
      viewCount: v.viewCount,
      publishedTime: v.publishedTime,
      duration: v.duration
    }));
    chrome.storage.local.set({
      [CACHE_KEY + tag]: { time: Date.now(), videos: slim }
    });
  }

  // ===== FETCH SEARCH RESULTS & BUILD GRID =====
  const TARGET_VIDEOS = 600;
  const MAX_PAGES_PER_QUERY = 12; // ~20 videos/page × 12 = ~240 per query

  function buildQueries(tag) {
    const UP = 'CAISAhAB';   // sort: upload date, type: video
    const VC = 'CAMSAhAB';   // sort: view count, type: video
    const R = '';             // relevance (default)

    // Fewer queries but we paginate deeply into each
    return [
      { q: tag, sp: UP },
      { q: tag, sp: R },
      { q: tag, sp: VC },
      { q: tag + ' latest', sp: UP },
      { q: tag + ' new', sp: UP },
      { q: tag + ' video', sp: UP },
      { q: tag + ' video', sp: R },
      { q: tag + ' 2026', sp: UP },
      { q: tag + ' 2025', sp: UP },
      { q: tag + ' trending', sp: R },
      { q: tag + ' reaction', sp: UP },
      { q: tag + ' review', sp: UP },
      { q: tag + ' hindi', sp: UP },
      { q: tag + ' vlog', sp: UP },
      { q: tag + ' live', sp: UP },
    ];
  }

  async function loadTagContent(tag, forceRefresh) {
    if (loading) return;

    const myLoadId = loadId; // capture current load ID

    // Check cache only if not force refresh
    if (!forceRefresh) {
      const cached = await getCachedVideos(tag);
      if (myLoadId !== loadId) return; // cancelled
      if (cached && cached.length > 0) {
        hideOriginalContent();
        buildVideoGrid(cached);
        updateVideoCount(cached.length);
        return;
      }
    }

    loading = true;

    // Show loading UI if not already shown (e.g. called from init, not selectTag)
    if (!document.getElementById('ytf-loading')) {
      removeCustomGrid();
      hideOriginalContent();
      showLoading();
      updateLoadingProgress(0, TARGET_VIDEOS, tag);
    }

    const seenIds = new Set();
    const allVideos = [];
    const queries = buildQueries(tag);

    const addVideos = (videos) => {
      for (const v of videos) {
        if (!seenIds.has(v.videoId) && isRecent(v.publishedTime)) {
          seenIds.add(v.videoId);
          allVideos.push(v);
        }
      }
    };

    try {
      // Process queries in batches of 3 (each query paginates deeply)
      for (let i = 0; i < queries.length; i += 3) {
        if (myLoadId !== loadId) return; // cancelled by new tag click
        if (allVideos.length >= TARGET_VIDEOS) break;

        const batch = queries.slice(i, i + 3);
        const results = await Promise.all(
          batch.map(item => fetchAllPages(item.q, item.sp, myLoadId))
        );

        if (myLoadId !== loadId) return; // cancelled

        for (const videos of results) {
          addVideos(videos);
        }

        updateLoadingProgress(allVideos.length, TARGET_VIDEOS, tag);
      }

      if (myLoadId !== loadId) return; // cancelled

      // Sort: newest first
      allVideos.sort((a, b) => timeToMinutes(a.publishedTime) - timeToMinutes(b.publishedTime));

      removeLoading();
      buildVideoGrid(allVideos);
      updateVideoCount(allVideos.length);
      setCachedVideos(tag, allVideos);
    } catch (err) {
      if (myLoadId !== loadId) return; // cancelled
      console.error('YTF: Error', err);
      removeLoading();
      if (allVideos.length > 0) {
        allVideos.sort((a, b) => timeToMinutes(a.publishedTime) - timeToMinutes(b.publishedTime));
        buildVideoGrid(allVideos);
        updateVideoCount(allVideos.length);
        setCachedVideos(tag, allVideos);
      }
    }

    loading = false;
  }

  // Convert "X hours/days/weeks/months ago" to minutes for sorting (lower = more recent)
  function timeToMinutes(t) {
    if (!t) return 999999;
    const lower = t.toLowerCase();
    const num = parseInt(lower) || 1;
    if (lower.includes('second')) return num / 60;
    if (lower.includes('minute')) return num;
    if (lower.includes('hour')) return num * 60;
    if (lower.includes('day')) return num * 1440;
    if (lower.includes('week')) return num * 10080;
    if (lower.includes('month')) return num * 43200;
    if (lower.includes('year')) return num * 525600;
    return 999999;
  }

  // ===== FETCH ALL PAGES for a single query (initial + continuations) =====
  async function fetchAllPages(query, sp, myLoadId) {
    const allVideos = [];

    try {
      // Step 1: Fetch initial search page HTML
      let url = 'https://www.youtube.com/results?search_query=' + encodeURIComponent(query);
      if (sp) url += '&sp=' + sp;
      const resp = await fetch(url, { credentials: 'include' });
      const html = await resp.text();

      const dataMatch = html.match(/var ytInitialData\s*=\s*(\{.*?\});\s*<\/script>/s);
      if (!dataMatch) return allVideos;

      const data = JSON.parse(dataMatch[1]);
      const firstVideos = extractVideos(data);
      allVideos.push(...firstVideos);

      // Extract continuation token from initial data
      let token = extractContinuationToken(data);

      // Extract API key from page (or use known public key)
      const keyMatch = html.match(/INNERTUBE_API_KEY":"([^"]+)"/);
      const apiKey = keyMatch ? keyMatch[1] : 'AIzaSyAO_FJ2SlqU8Q4STEHLGCilw_Y9_11qcW8';

      // Step 2: Fetch continuation pages
      for (let page = 0; page < MAX_PAGES_PER_QUERY && token; page++) {
        if (myLoadId !== undefined && myLoadId !== loadId) return allVideos; // cancelled
        try {
          const contResp = await fetch(
            'https://www.youtube.com/youtubei/v1/search?key=' + apiKey + '&prettyPrint=false',
            {
              method: 'POST',
              credentials: 'include',
              headers: {
                'Content-Type': 'application/json',
                'X-Youtube-Client-Name': '1',
                'X-Youtube-Client-Version': '2.20260220.00.00'
              },
              body: JSON.stringify({
                context: {
                  client: {
                    clientName: 'WEB',
                    clientVersion: '2.20260220.00.00',
                    hl: 'en',
                    gl: 'IN'
                  }
                },
                continuation: token
              })
            }
          );

          if (!contResp.ok) break;

          const contData = await contResp.json();
          const contVideos = extractContinuationVideos(contData);

          if (contVideos.length === 0) break;
          allVideos.push(...contVideos);

          token = extractContinuationNextToken(contData);
        } catch (e) {
          break;
        }
      }
    } catch (e) {
      console.error('YTF: fetchAllPages error', e);
    }

    return allVideos;
  }

  // ===== EXTRACT CONTINUATION TOKEN from initial ytInitialData =====
  function extractContinuationToken(data) {
    try {
      const contents = data?.contents?.twoColumnSearchResultsRenderer
        ?.primaryContents?.sectionListRenderer?.contents;
      if (!contents) return null;
      for (const section of contents) {
        const token = section?.continuationItemRenderer
          ?.continuationEndpoint?.continuationCommand?.token;
        if (token) return token;
      }
    } catch (e) {}
    return null;
  }

  // ===== EXTRACT VIDEOS from continuation API response =====
  function extractContinuationVideos(data) {
    const videos = [];
    try {
      const actions = data?.onResponseReceivedCommands;
      if (!actions) return videos;
      for (const action of actions) {
        const items = action?.appendContinuationItemsAction?.continuationItems;
        if (!items) continue;
        for (const item of items) {
          const sectionItems = item?.itemSectionRenderer?.contents;
          if (sectionItems) {
            for (const si of sectionItems) {
              if (si?.videoRenderer) {
                videos.push(parseVideoRenderer(si.videoRenderer));
              }
            }
          }
        }
      }
    } catch (e) {}
    return videos.filter(v => v.videoId && v.title);
  }

  // ===== EXTRACT NEXT CONTINUATION TOKEN from continuation response =====
  function extractContinuationNextToken(data) {
    try {
      const actions = data?.onResponseReceivedCommands;
      if (!actions) return null;
      for (const action of actions) {
        const items = action?.appendContinuationItemsAction?.continuationItems;
        if (!items) continue;
        for (const item of items) {
          const token = item?.continuationItemRenderer
            ?.continuationEndpoint?.continuationCommand?.token;
          if (token) return token;
        }
      }
    } catch (e) {}
    return null;
  }

  // ===== CHECK IF VIDEO IS RECENT (less than ~6 months old) =====
  function isRecent(publishedTime) {
    if (!publishedTime) return true;
    const t = publishedTime.toLowerCase();

    if (t.includes('second') || t.includes('minute') || t.includes('hour')) return true;
    if (t.includes('day')) return true;
    if (t.includes('week')) return true; // all weeks are < 6 months
    if (t.includes('month')) {
      const num = parseInt(t) || 0;
      return num <= 6;
    }
    if (t.includes('year')) return false;
    if (t.includes('stream') || t.includes('premier')) return true;

    return true;
  }

  // ===== EXTRACT VIDEOS =====
  function parseVideoRenderer(v) {
    return {
      videoId: v.videoId || '',
      title: v.title?.runs?.map(r => r.text).join('') || '',
      thumbnail: v.thumbnail?.thumbnails?.pop()?.url || '',
      channelName: v.ownerText?.runs?.[0]?.text || '',
      channelAvatar: v.channelThumbnailSupportedRenderers
        ?.channelThumbnailWithLinkRenderer?.thumbnail?.thumbnails?.[0]?.url || '',
      viewCount: v.viewCountText?.simpleText || v.viewCountText?.runs?.map(r => r.text).join('') || '',
      publishedTime: v.publishedTimeText?.simpleText || '',
      duration: v.lengthText?.simpleText || ''
    };
  }

  function extractVideos(data) {
    const videos = [];
    try {
      const contents = data?.contents?.twoColumnSearchResultsRenderer
        ?.primaryContents?.sectionListRenderer?.contents;
      if (!contents) return videos;
      for (const section of contents) {
        const items = section?.itemSectionRenderer?.contents;
        if (!items) continue;
        for (const item of items) {
          if (item?.videoRenderer) videos.push(parseVideoRenderer(item.videoRenderer));
        }
      }
    } catch (e) {}
    return videos.filter(v => v.videoId && v.title);
  }

  // ===== BUILD VIDEO GRID =====
  function buildVideoGrid(videos) {
    removeCustomGrid();

    const grid = document.createElement('div');
    grid.id = 'ytf-video-grid';

    videos.forEach(v => {
      const card = document.createElement('a');
      card.className = 'ytf-video-card';
      card.href = 'https://www.youtube.com/watch?v=' + v.videoId;
      card.target = '_blank';
      card.style.textDecoration = 'none';
      card.style.color = 'inherit';

      card.innerHTML = `
        <div class="ytf-thumb-wrap">
          <img src="${v.thumbnail}" alt="" loading="lazy" />
          ${v.duration ? `<span class="ytf-duration">${v.duration}</span>` : ''}
        </div>
        <div class="ytf-video-info">
          ${v.channelAvatar ? `<img class="ytf-channel-avatar" src="${v.channelAvatar}" alt="" />` : '<div class="ytf-channel-avatar"></div>'}
          <div class="ytf-text-wrap">
            <div class="ytf-video-title">${escapeHtml(v.title)}</div>
            <div class="ytf-video-meta">
              <span>${escapeHtml(v.channelName)}</span>
              <span>${v.viewCount}${v.publishedTime ? ' · ' + v.publishedTime : ''}</span>
            </div>
          </div>
        </div>
      `;

      grid.appendChild(card);
    });

    // Insert grid after the chip bar
    const primary = document.querySelector('ytd-browse[page-subtype="home"] #primary') ||
                    document.querySelector('ytd-browse #primary') ||
                    document.querySelector('#primary') ||
                    document.querySelector('#content');

    if (primary) {
      primary.appendChild(grid);
    }
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  // ===== HIDE/SHOW ORIGINAL CONTENT =====
  function hideOriginalContent() {
    const contents = document.querySelector('ytd-browse[page-subtype="home"] ytd-rich-grid-renderer') ||
                     document.querySelector('ytd-rich-grid-renderer') ||
                     document.querySelector('ytd-browse #contents');
    if (contents) {
      contents.style.display = 'none';
      contents.setAttribute('data-ytf-hidden', '1');
    }
  }

  function showOriginalContent() {
    const contents = document.querySelector('[data-ytf-hidden]');
    if (contents) {
      contents.style.removeProperty('display');
      contents.removeAttribute('data-ytf-hidden');
    }
  }

  function removeCustomGrid() {
    const grid = document.getElementById('ytf-video-grid');
    if (grid) grid.remove();
  }

  function showLoading() {
    removeLoading();
    const el = document.createElement('div');
    el.id = 'ytf-loading';
    el.className = 'ytf-loading';
    el.innerHTML = `
      <div class="ytf-loader-tag" id="ytf-loader-tag"></div>
      <div class="ytf-loader-count" id="ytf-loader-count">0</div>
      <div class="ytf-loader-text">videos found</div>
      <div class="ytf-loader-bar-wrap"><div class="ytf-loader-bar" id="ytf-loader-bar"></div></div>
      <div class="ytf-loader-text" id="ytf-loader-status">Searching...</div>
    `;

    const primary = document.querySelector('ytd-browse[page-subtype="home"] #primary') ||
                    document.querySelector('ytd-browse #primary') ||
                    document.querySelector('#primary');
    if (primary) primary.appendChild(el);
  }

  function updateVideoCount(count) {
    const bar = document.getElementById('ytf-chip-bar');
    if (!bar) return;
    let counter = document.getElementById('ytf-count');
    if (!counter) {
      counter = document.createElement('span');
      counter.id = 'ytf-count';
      counter.style.cssText = 'margin-left:auto;font-size:12px;color:#aaa;font-family:Roboto,Arial,sans-serif;white-space:nowrap;flex-shrink:0;';
      bar.appendChild(counter);
    }
    counter.textContent = count + ' videos';
  }

  function updateLoadingProgress(count, total, tag) {
    const countEl = document.getElementById('ytf-loader-count');
    const barEl = document.getElementById('ytf-loader-bar');
    const statusEl = document.getElementById('ytf-loader-status');
    const tagEl = document.getElementById('ytf-loader-tag');

    if (countEl) countEl.textContent = count;
    if (barEl) barEl.style.width = Math.min((count / total) * 100, 100) + '%';
    if (statusEl) statusEl.textContent = count >= total ? 'Almost done...' : 'Searching for latest videos...';
    if (tagEl) tagEl.textContent = '#' + tag;
  }

  function removeLoading() {
    const el = document.getElementById('ytf-loading');
    if (el) el.remove();
  }

  // ===== OBSERVER =====
  function startObserver() {
    const setup = (target) => {
      const observer = new MutationObserver(() => {
        if (tags.length === 0) return;
        if (!document.querySelector('.ytf-chip') && isHomePage()) {
          tryInjectChips();
        }
      });
      observer.observe(target, { childList: true, subtree: true });
    };

    const app = document.querySelector('ytd-app');
    if (app) {
      setup(app);
    } else {
      const bo = new MutationObserver(() => {
        if (document.querySelector('ytd-app')) {
          bo.disconnect();
          setup(document.querySelector('ytd-app'));
        }
      });
      bo.observe(document.body, { childList: true, subtree: true });
    }
  }

  // ===== SPA NAVIGATION =====
  document.addEventListener('yt-navigate-finish', () => {
    document.querySelectorAll('.ytf-chip').forEach(el => el.remove());
    removeCustomGrid();

    setTimeout(() => {
      if (isHomePage()) {
        tryInjectChips();
        if (activeTag) {
          // Always fresh videos on navigation
          loadTagContent(activeTag, true);
        }
      }
    }, 500);
  });

  // ===== SETTINGS CHANGE =====
  chrome.storage.onChanged.addListener((changes) => {
    if (changes.tags) {
      tags = changes.tags.newValue || [];
      document.querySelectorAll('.ytf-chip').forEach(el => el.remove());
      if (tags.length > 0) {
        injectStyles();
        if (isHomePage()) tryInjectChips();
      } else {
        const s = document.getElementById(STYLE_ID);
        if (s) s.remove();
        removeCustomGrid();
        showOriginalContent();
      }
    }
  });

  // ===== INIT =====
  // Always force refresh on page load — fresh videos every time
  loadTags(true);
  startObserver();
  setTimeout(() => loadTags(true), 1000);
  setTimeout(() => loadTags(true), 2500);
})();
