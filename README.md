# Latin Macronizer for Obsidian

## Install with BRAT

1. Install and enable [BRAT](https://github.com/TfTHacker/obsidian42-brat) in Obsidian’s Community plugins.
2. Open BRAT settings, choose **Add beta plugin**, and paste `https://github.com/WinstonWolfie/obsidian-latin-macronizer`.
3. Select the latest release, add the plugin and enable **Latin Macronizer**. Leave it in BRAT’s list to receive updates.

## Manual installation

Download [latin-macronizer.zip](https://github.com/WinstonWolfie/obsidian-latin-macronizer/releases/latest/download/latin-macronizer.zip). Extract latin-macronizer.zip into your vault's .obsidian/plugins folder. Restart Obsidian and enable Latin Macronizer under Settings → Community plugins.

## Usage

In editing mode, select a passage or leave the selection empty for the **whole note**. Open the command palette and search for Latin Macronizer.

- **Add or adjust macrons** opens a preview. On desktop, hover over amber vowels for possible readings. Click any underlined vowel to change it, including in unknown words. Apply commits one edit. Cancel or Escape discards it.
- **Remove macrons** removes macrons immediately. Undo restores the original.

## Mobile

Install with BRAT as above, or copy or sync the extracted plugin folder to the mobile vault’s .obsidian/plugins/latin-macronizer directory, including main.js, styles.css and manifest.json. Enable Latin Macronizer in Community plugins. The embedded dictionary works offline.

Open **Add or adjust macrons** from the command palette. Tap a word to see larger vowel buttons. Tap a button to toggle its macron, or choose a complete reading below the buttons. Amber marks only the uncertain vowels. For example, tap **dīvīna**, then choose **dīvīnā** to lengthen the final a.

Use Previous and Next for passages longer than 100 words. **Apply** saves all pages in one edit. **Cancel** discards changes on every page.

## Desktop

Try “Mala amo.” The preview shows “Mala amō.” Click the first a to get “Māla amō.”

The offline dictionary preserves spelling and case, merges i/j and u/v for lookup and tries -que, -ve and -ne for unknown words. The preview adds shared macrons and preserves your input on ambiguous vowels. There is no contextual analysis. Select Latin passages in mixed-language notes.

The preview displays Markdown source. Common frontmatter, fenced and inline code, wiki links, link destinations, tags, HTML tags, comments, URLs and dollar math are skipped using pattern matching. Nested syntax, indented code, custom extensions and unusual markup can be misread. Review before applying. Automatic lookup requires a complete word.

For example, **divina** becomes **dīvīna**. Both readings agree on the two long i’s. Only the final **a** is amber. Click it to choose **dīvīnā**.

## Development

Run python build.py alongside ../anki-latin-macronizer/latin.db to embed the Anki dictionary and produce main.js and the zip. Run python test.py with quickjs-ng installed. For touch tests, install Playwright and its Chromium browser, then run python test_mobile.py. These use a simulated Obsidian interface. Only the build and tests use Python.

For BRAT updates, publish a GitHub release tagged with the exact version from manifest.json (no v prefix). Attach main.js, styles.css and manifest.json as individual assets alongside latin-macronizer.zip.

Based on [Anki Latin Macronizer](https://github.com/WinstonWolfie/anki-latin-macronizer) and [Johan Winge’s Latin Macronizer](https://github.com/Alatius/latin-macronizer/tree/81f95a10a46f394e43e0e45ab445c1e0fa2c06b5), copyright 2015–2023. Distributed under GNU GPL v3. See LICENSE.
