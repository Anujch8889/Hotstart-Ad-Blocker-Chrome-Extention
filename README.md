# Hotstart Ad Blocker 🛡️

A powerful, lightweight Chrome extension that blocks ads, trackers, and annoyances for a faster, cleaner browsing experience.

## Features

- 🚀 **Fast & Lightweight** — Uses Chrome Manifest V3's `declarativeNetRequest` for native-level performance
- 🔒 **Privacy Focused** — Blocks trackers from Google, Facebook, and 20+ ad networks
- 🎨 **Cosmetic Filtering** — Hides ad elements using CSS rules for a clean page appearance
- 📊 **Detailed Statistics** — Track how many ads are blocked per page and overall
- ✅ **Whitelist Support** — Easily disable blocking for specific sites
- ✏️ **Custom Filters** — Add your own AdBlock-syntax rules
- 📤 **Import/Export** — Back up and restore your settings
- 🌙 **Premium Dark UI** — Beautiful, modern interface with glassmorphism design

## Architecture (SOLID Principles)

| Principle | Implementation |
|-----------|---------------|
| **Single Responsibility** | Each module has one job: `FilterEngine` matches, `RuleParser` parses, `StatsService` tracks |
| **Open/Closed** | New filter types via new parser variants — no engine changes needed |
| **Liskov Substitution** | All services follow consistent `init()`/`destroy()` lifecycle |
| **Interface Segregation** | Popup communicates only through `MessageBus`, never touches services directly |
| **Dependency Inversion** | Core engine has zero Chrome API dependencies — fully testable |

## Project Structure

```
├── manifest.json           # MV3 configuration
├── src/
│   ├── core/               # Pure business logic
│   ├── services/           # Chrome API wrappers
│   ├── background/         # Service worker
│   ├── content/            # DOM injection
│   ├── popup/              # Extension popup UI
│   ├── options/            # Settings page
│   └── shared/             # Constants, messaging, logging
├── assets/
│   ├── icons/              # Extension icons
│   ├── filters/            # Bundled filter lists
│   └── rules/              # DNR rules
└── tests/                  # Unit tests
```

## Installation (Developer Mode)

1. Clone or download this repository
2. Open Chrome and navigate to `chrome://extensions`
3. Enable **Developer mode** (top right)
4. Click **Load unpacked** and select the project folder
5. The Hotstart shield icon appears in your toolbar — you're protected! 🛡️

## Usage

- **Click the icon** to see blocked count and toggle blocking
- **Whitelist a site** by clicking the ✚ button in the popup
- **Right-click → Options** to manage filter lists, custom rules, and view statistics

## License

MIT
