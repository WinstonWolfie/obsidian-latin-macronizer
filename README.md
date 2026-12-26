# Latin Macronizer for Obsidian

Extract latin-macronizer.zip into your vault's .obsidian/plugins folder. Restart Obsidian and enable Latin Macronizer under Settings → Community plugins.

In editing mode, select a passage or leave the selection empty for the **whole note**. Open the command palette and search for Latin Macronizer.

- **Add or adjust macrons** opens a preview. Hover over amber vowels for possible readings. Click any underlined vowel to change it, including in unknown words. Apply commits one edit. Cancel or Escape discards it.
- **Remove macrons** removes macrons immediately. Undo restores the original.

Try “Mala amo.” The preview shows “Mala amō.” Click the first a to get “Māla amō.”

The offline dictionary preserves spelling and case, merges i/j and u/v for lookup and tries -que, -ve and -ne for unknown words. The preview adds shared macrons and preserves your input on ambiguous vowels. There is no contextual analysis. Select Latin passages in mixed-language notes.

The preview displays Markdown source. Common frontmatter, fenced and inline code, wiki links, link destinations, tags, HTML tags, comments, URLs and dollar math are skipped using pattern matching. Nested syntax, indented code, custom extensions and unusual markup can be misread. Review before applying. Automatic lookup requires a complete word.

For example, **divina** becomes **dīvīna**. Both readings agree on the two long i’s. Only the final **a** is amber. Click it to choose **dīvīnā**.

## Development

Run python build.py alongside ../anki-latin-macronizer/latin.db to embed the Anki dictionary and produce main.js and the zip. Run python test.py with quickjs-ng installed. Only the build and tests use Python.

Based on [Anki Latin Macronizer](https://github.com/WinstonWolfie/anki-latin-macronizer) and [Johan Winge’s Latin Macronizer](https://github.com/Alatius/latin-macronizer/tree/81f95a10a46f394e43e0e45ab445c1e0fa2c06b5), copyright 2015–2023. Distributed under GNU GPL v3. See LICENSE.
