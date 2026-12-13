
# mk-archive - Development Guidelines

## Project Overview

mk-archive is a fan-made karaoke stream archive website for Makura Yuzuha (柚羽まくら).

The website provides:
- Karaoke stream archives
- Song and artist search
- Setlists with YouTube timestamp links
- Yearly song and artist rankings
- Singing history and statistics

The website is hosted on GitHub Pages.

## Technical Stack

- HTML5
- CSS3
- Vanilla JavaScript (ES Modules)
- Node.js for CSV-to-JSON conversion
- GitHub Pages for hosting

### Constraints

- Do not introduce React, Vue, or other frontend frameworks.
- Do not introduce Vite, Webpack, or other bundlers.
- Do not add a backend server or database.
- Do not introduce TypeScript unless explicitly requested.
- Avoid unnecessary dependencies.
- Use native browser APIs whenever practical.
- Do not minify or bundle JavaScript/CSS unless explicitly requested.

The project should remain simple, lightweight, and easy to maintain.

## Project Structure

```text
mk-archive/
├── AGENTS.md
├── README.md
├── specification/
│   ├── SPEC.md
│   └── design-reference.png
├── source/
│   └── songs.csv
├── scripts/
│   └── convert-csv.js
├── docs/
│   ├── index.html
│   ├── css/
│   ├── js/
│   ├── images/
│   └── data/
├── package.json
└── package-lock.json
```

- `specification/`: Requirements and design references.
- `source/`: Source CSV data.
- `scripts/`: Data conversion and validation utilities.
- `docs/`: Public website files served by GitHub Pages.
- `docs/data/`: Generated JSON data.

Do not change this structure without explaining the reason.

## Data Management

The CSV file is the source of truth.

Data flow:

1. Maintain karaoke records in a spreadsheet.
2. Export the records to CSV.
3. Convert CSV to JSON using Node.js.
4. Load the generated JSON from the frontend.

### Rules

- Do not manually edit generated JSON files.
- Do not modify source CSV data without explicit permission.
- Validate CSV records during conversion.
- Report validation errors with row numbers.
- Preserve Japanese text and UTF-8 encoding.
- Convert timestamps into seconds.
- Extract YouTube video IDs from URLs.
- Keep original song and artist names unchanged.
- Do not add external APIs or runtime CSV dependencies.

The frontend should load JSON once and perform search, filtering, and aggregation in memory.

## Frontend Architecture

Use native ES Modules.

Separate responsibilities into modules as appropriate:

- `app.js`: Application initialization and shared state.
- `data.js`: JSON loading and data access.
- `search.js`: Search, filtering, and sorting.
- `ranking.js`: Rankings and statistics.
- `archive.js`: Stream archive and setlist logic.

Keep business logic separate from DOM manipulation.

Avoid unnecessary abstractions or excessive module splitting.

## UI / UX Guidelines

Follow the design reference in:

`specification/design-reference.png`

### Design Concept

- Japanese commuter train interior at night.
- Urban nightscape visible through train windows.
- Moon visible between city buildings.
- Dark navy and muted purple color palette.
- Soft moonlight and subtle accent colors.
- Calm, nostalgic atmosphere.

### Requirements

- Responsive design for desktop and mobile.
- Mobile-first implementation where practical.
- Readability takes priority over decorative effects.
- Use semantic HTML.
- Support keyboard navigation.
- Maintain sufficient text contrast.
- Respect `prefers-reduced-motion`.
- Avoid unnecessary animations and heavy visual effects.

The design reference is a visual guide, not an image to be used directly as the page background.

Keep background illustrations separate from HTML/CSS UI elements.

## Search and Ranking

- Search should support Japanese text.
- Search song names and artist names.
- Support filtering by artist and year.
- Provide stable and predictable sorting.
- Paginate or limit rendered results.
- Do not render thousands of DOM elements at once.
- Calculate rankings dynamically from the loaded data.
- Do not maintain separate precomputed ranking files.

Song identity should be based on both song name and artist name.

## YouTube Integration

- Use YouTube video IDs and timestamps to generate playback links.
- Open videos at the corresponding start time.
- Do not download or redistribute YouTube videos or audio.
- Use YouTube thumbnails only through supported public thumbnail URLs.
- Provide fallback UI for missing or unavailable thumbnails.
- Do not require the YouTube Data API for basic functionality.

## Security and Reliability

- Treat CSV and JSON values as untrusted input.
- Prefer `textContent` over `innerHTML` for dynamic text.
- Do not execute or evaluate data as JavaScript.
- Validate generated URLs and video IDs.
- Do not include API keys, credentials, or secrets in public files.
- Avoid unnecessary third-party scripts.
- Do not silently ignore invalid data.

## Testing and Validation

Use Node.js built-in testing tools where practical.

At minimum, verify:

- CSV parsing and validation
- Timestamp conversion
- YouTube video ID extraction
- Search and filtering
- Ranking aggregation
- Handling of empty or malformed data

Ensure the website works with thousands of records.

Before completing a task:

1. Run relevant tests.
2. Confirm generated data is valid.
3. Check for obvious frontend errors.
4. Summarize the changes.
5. Report any remaining issues.

Do not claim tests passed unless they were actually executed.

## Git and Development Workflow

- Use `main` as the stable branch.
- Prefer feature branches for substantial changes.
- Keep changes focused and reviewable.
- Do not commit generated temporary files.
- Do not commit `node_modules/`.
- Do not perform unrelated refactoring.
- Do not force-push or rewrite history without permission.
- Do not deploy or publish changes without explicit permission.

## Documentation

- Keep `README.md` up to date.
- Document setup, data conversion, and local development commands.
- Keep detailed functional specifications in `specification/SPEC.md`.
- Update documentation when behavior or requirements change.

## Communication

- Communicate with the user in Japanese.
- Write code identifiers and filenames in English.
- Use Japanese for user-facing UI text.
- Explain significant technical decisions briefly.
- Present trade-offs when multiple approaches are possible.
- Ask before introducing major architectural changes.
- Prefer simple, maintainable solutions over complex abstractions.
