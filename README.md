# YT Tag Filter

A Chrome extension that replaces YouTube's default recommendation chips with your own custom tags. Click any tag to instantly discover 600+ fresh videos — displayed right on your homepage.

![Chrome](https://img.shields.io/badge/Chrome-Extension-green?logo=googlechrome&logoColor=white)
![Manifest V3](https://img.shields.io/badge/Manifest-V3-blue)
![Version](https://img.shields.io/badge/version-2.0.0-red)

---

## Features

- **Custom Tags** — Create unlimited tags like "carryminati", "ai news", "gaming" etc.
- **Homepage Integration** — Replaces YouTube's default chips with your tags
- **600+ Videos Per Tag** — Deep search with pagination, not just 20 results
- **Fresh Content** — Only shows videos from the last 6 months, sorted newest first
- **Loading Animation** — Live progress bar with video count while fetching
- **Smart Caching** — 30-minute cache so revisiting tags is instant
- **New Tab** — Videos open in a new tab, your feed stays intact
- **Ad Free** — Automatically hides feed ads and promoted content
- **Dark Theme** — Matches YouTube's native dark mode UI
- **Cross-Device Sync** — Tags sync across devices via Chrome storage

---

## Installation

1. **Download** — Click the green **"Code"** button above → **"Download ZIP"**
2. **Extract** — Unzip the downloaded file
3. **Open Chrome** — Go to `chrome://extensions`
4. **Enable Developer Mode** — Toggle it ON (top-right corner)
5. **Load Extension** — Click **"Load unpacked"** → Select the extracted `yt-tag-filter` folder
6. **Done!** — Click the extension icon to add your tags

---

## How to Use

### Adding Tags
1. Click the **YT Tag Filter** icon in your Chrome toolbar
2. Type a tag (e.g. `carryminati`, `tech news`, `cooking`)
3. Press **Enter** or click the **+** button
4. Your tag appears as a chip on YouTube's homepage

### Browsing Videos
1. Go to **youtube.com**
2. You'll see your custom tags replacing YouTube's default chips
3. Click any tag → Loading animation shows → 600+ videos load
4. Videos are sorted **newest first**
5. Click **"All"** to go back to YouTube's default recommendations

---

## How It Works

```
User clicks tag
      ↓
15 search queries generated (different keywords + sort orders)
      ↓
Each query paginates up to 12 pages via YouTube's continuation API
      ↓
~3600 raw videos fetched → deduplicated → filtered (< 6 months old)
      ↓
600+ unique videos displayed in a responsive grid, newest first
```

**Search Strategy:**
- Combines tag with variations: `latest`, `new`, `trending`, `reaction`, `review`, etc.
- Uses 3 sort modes: Upload Date, View Count, Relevance
- Fetches 3 queries in parallel for speed
- Deep pagination via YouTube's InnerTube continuation API

---

## Project Structure

```
yt-tag-filter/
├── manifest.json           # Extension config (Manifest V3)
├── content/
│   └── content.js          # Main script — chips, fetching, video grid
├── popup/
│   ├── popup.html          # Extension popup UI
│   ├── popup.css           # Popup styling (dark theme)
│   └── popup.js            # Tag management logic
├── background/
│   └── background.js       # Service worker (storage init)
└── icons/
    ├── icon16.png
    ├── icon48.png
    └── icon128.png
```

---

## Tech Stack

- **Chrome Extension Manifest V3**
- **Vanilla JavaScript** (no frameworks, no dependencies)
- **YouTube InnerTube API** for deep pagination
- **Chrome Storage API** — `sync` for tags, `local` for video cache
- **MutationObserver** for YouTube SPA navigation handling

---

## Permissions

| Permission | Why |
|---|---|
| `storage` | Save your custom tags (synced across devices) |
| `unlimitedStorage` | Cache video results locally for fast loading |

**No data is collected or sent anywhere. Everything stays on your device.**

---

## Browser Support

| Browser | Supported |
|---|---|
| Google Chrome | Yes |
| Microsoft Edge | Yes |
| Brave | Yes |
| Opera | Yes |
| Firefox | No (Manifest V3 differences) |

---

## Contributing

1. Fork this repo
2. Create a branch (`git checkout -b feature/awesome`)
3. Commit changes (`git commit -m 'Add awesome feature'`)
4. Push (`git push origin feature/awesome`)
5. Open a Pull Request

---

## License

This project is open source and available under the [MIT License](LICENSE).

---

**Made with Claude Code**
