# Orbit Qbank: web app + Android app

Orbit is a private, on-device study app for importing HTML MCQ exports and practising them together. It includes custom modules, tutor and exam modes, bookmarks, a mistake notebook, notes, session review and progress backups.

Browse original tests directly on the dashboard or under **Original tests**. Filter by bank and subject, search test names, and choose **Tutor mode** or **Exam mode** to practise the entire test in its original question order without configuring a custom module. Tutor mode checks answers as you go; exam mode reveals them on submission. Each mode resumes its own unfinished session; after completion, choosing it starts a fresh attempt. Custom modules remain available separately.

System-wise folders such as Endocrine and Respiratory appear as separate **Integrated:** subjects in the test browser, library and custom-module filters. If a previously imported bank still shows **Integrated systems**, re-import that same file to recover its original system folders; question progress and sessions are retained. The classification follows the original folder, not inferred question content.

The website and Android package contain **only app code**. Import your own HTML files in the app; no question banks or progress are uploaded to a server. Images and video links embedded in the original exports may still require internet or original-platform access.

## Use the web app

Serve the `www/` folder from any HTTPS static host. For GitHub Pages:

1. Put the contents of this folder in a repository.
2. Push to its `main` branch.
3. In repository **Settings → Pages**, select **GitHub Actions** as the source.
4. The `Deploy Orbit web app` workflow publishes `www/`; its deployment URL appears in the workflow run.

On iPad or iPhone, open that HTTPS URL in Safari, choose **Share → Add to Home Screen**, then open Orbit from the Home Screen. Tap **Import banks → Choose HTML files** and select the exports from Files, Downloads or iCloud Drive. Keep the app open while large banks import. The 91 MB Cerebellum export is read in chunks.

The app stores question banks, bookmarks, notes and sessions in browser IndexedDB on that device. Storage is not shared between Safari and the Android app or between devices. Export a progress backup before clearing site data, uninstalling or switching devices; import the same bank files before restoring.

## Local hosting on iPad

Download the [single-file Orbit app](https://github.com/pulkit25121997/mcq/raw/refs/heads/main/orbit-local.html) or [local-hosting ZIP](https://github.com/pulkit25121997/mcq/raw/refs/heads/main/orbit-local-web.zip). Styles and scripts are embedded, so server apps that share only one file can load the complete interface. Orbit itself cannot start or control the server app.

1. Save `orbit-local.html` in Files, or extract the ZIP to get `index.html`.
2. In your server app, select that HTML file to serve (or its containing folder).
3. Start the server and open its displayed address in Safari. If necessary, append `/index.html`. Do not open `index.html` directly in the Files preview.
4. Import your HTML question banks using Orbit's **Import banks** screen.

Use the same host and port each time: browser storage belongs to that address. The locally hosted app and the Vercel app have separate storage. To move progress, export it from the old address, import the same banks at the new address, then restore the backup. Keep the server app running as required by iPadOS.

Local hosting does not add DASH/DRM playback support, override remote servers' CORS policies, or bypass access restrictions. Protected Core BTR videos still require a supported authorized player. Remote images and videos are not included in the web-only ZIP. Orbit labels these DRM-protected streams as "Video explanation (protected)" instead of showing a player that cannot start; re-import the Core BTR bank to pick up the label.

After changing `www/`, run `python3 package_local.py` to rebuild the single-file app and ZIP. The Vercel app continues to use the separate assets in `www/`.

## Android

Capacitor wraps the same `www/` app in an Android WebView. The `Build Android APK` workflow installs the Android SDK in GitHub Actions and builds a debug APK; downloads are available under the run's **Artifacts**. When triggered by a published GitHub Release, the workflow also attaches `app-debug.apk` to that release.

To build locally, install Node.js 22, JDK 21 and Android SDK Platform 35 / Build Tools, then run:

```sh
npm install
npx cap add android
npx cap sync android
cd android
./gradlew assembleDebug
```

The APK is at `android/app/build/outputs/apk/debug/app-debug.apk`. Android may ask you to approve installation from the browser or file manager.

## Local web development and tests

Serve `www/` over HTTP (for example `python3 -m http.server 8780 --directory www`), then open `http://localhost:8780`. To run the browser checks, install Playwright's Chromium browser and use:

```sh
npm install
npx playwright install chromium
QBANK_DIR=/path/to/your/html-exports npm test
```

`QBANK_DIR=/path/to/your/html-exports npm run test:full-import` also imports all seven source exports, including the large Cerebellum file. Set `FILES` to a comma-separated list to choose other filenames.

## Supported exports

The importer reads the embedded `TESTS_LIST` JSON from HTML without executing imported scripts. It sanitizes rich text, keeps source/module attribution, deduplicates identical questions within a platform, and keeps different platforms separate. Known exports include Marrow, Core BTR and Cerebellum. Other HTML exports work if they use the same embedded structure.

## Privacy and limitations

- All imported content and study progress remain in local browser storage; there is no account, analytics, sync or question-bank upload.
- Browser storage can be cleared by the user or browser. Export progress backups regularly.
- The app does not bundle, publish, or redistribute the original question banks.
- Original remote media can be unavailable or access restricted. The app does not bypass platform protections.
- This is a personal study tool, not medical advice and not affiliated with any source platform.
