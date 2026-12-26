const {Plugin, Modal, Notice, Platform} = require("obsidian");
const data = /*DICTIONARY*/;
// Keep only row offsets in memory. The build sorts keys for binary search.
let offsets;
function lookup(key) {
    if (!offsets) {
        let rows = 1;
        for (let i = 0; i < data.length; i++) if (data.charCodeAt(i) === 10) rows++;
        offsets = new Uint32Array(rows + 1);
        let row = 1;
        for (let i = 0; i < data.length; i++)
            if (data.charCodeAt(i) === 10) offsets[row++] = i + 1;
        offsets[row] = data.length + 1;
    }
    let lo = 0, hi = offsets.length - 1;
    while (lo < hi) {
        const mid = (lo + hi) >>> 1;
        const start = offsets[mid], end = data.indexOf(" ", start);
        const word = data.slice(start, end);
        if (key === word) return data.slice(end + 1, offsets[mid + 1] - 1);
        if (key < word) hi = mid;
        else lo = mid + 1;
    }
}

function readings(word) {
    word = word.normalize().replace(/[āēīōūȳ]/gi, c => toggle(c, true));
    const key = word.toLowerCase().replace(/[āēīōūȳvj]/g, c =>
        "aeiouyui"["āēīōūȳvj".indexOf(c)]);
    let masks = lookup(key);
    if (!masks && /(?:que|ve|ne)$/i.test(word))
        masks = lookup(key.slice(0, key.endsWith("que") ? -3 : -2));
    if (!masks) return [];
    return [...new Set(masks.split(",").map(mask =>
        word.replace(/[aeiouy]/gi, (c, i) =>
            Math.floor(Number(mask) / 2 ** i) % 2 ? toggle(c) : c)))].sort();
}

function toggle(c, remove = false) {
    const d = c.normalize("NFD");
    if (!/^[aeiouy]/i.test(d)) return c;
    if (d.includes("\u0304")) return d.replace(/\u0304/g, "").normalize();
    return remove ? c : (d + "\u0304").normalize();
}

const letters = /\p{L}\p{M}*/gu;
// Scan the entire note so selections inside protected regions stay protected.
const frontmatter = /^---[ \t]*\r?\n(?:[^\n]*\n)*?(?:---|\.\.\.)[ \t]*(?=\r?\n|$)/;
const tokens = /^ {0,3}(```+|~~~+)[^\n]*\n[\s\S]*?(?:^ {0,3}\1[`~]*[ \t]*\r?$|(?![\s\S]))|(`+)[\s\S]*?\2|%%[\s\S]*?%%|<!--[\s\S]*?-->|<(script|style|pre|code)\b[^>]*>[\s\S]*?<\/\3\s*>|<(?:[^>"']|"[^"]*"|'[^']*')*>|\$\$[\s\S]*?\$\$|\$[^$\n]+\$|!?\[\[[^\]]*\]\]|!\[[^\]\n]*\]|\]\((?:[^()\n]|\([^()\n]*\))*\)|^ {0,3}\[[^\]\n]+\]:.*$|\]\[[^\]\n]*\]|(?:https?:\/\/|www\.)[^\s<>]+|[\w.+-]+@[\w.-]+|(?:#|\^)[\p{L}\p{M}\d_/-]+|&(?:#\w+|\w+);|(?<word>\p{L}[\p{L}\p{M}\d]*)/gimu;

function transform(note, start, end, remove) {
    const parts = [];
    let cursor = start;
    const scan = new RegExp(tokens);
    scan.lastIndex = frontmatter.exec(note)?.[0].length || 0;
    for (const m of note.matchAll(scan)) {
        if (m.index >= end) break;
        if (!m.groups.word) continue;
        const a = Math.max(start, m.index);
        const b = Math.min(end, m.index + m[0].length);
        if (b <= a) continue;
        parts.push({text: note.slice(cursor, a)});
        const word = note.slice(a, b);
        const options = remove || word !== m[0] ? [] : readings(word);
        const ambiguous = [];
        let text = remove ? word.replace(letters, c => toggle(c, true)) : word;
        if (options.length) {
            const chars = word.normalize().split("");
            for (let i = 0; i < chars.length; i++) {
                const first = options[0][i];
                if (options.some(option => option[i] !== first)) ambiguous.push(i);
                else if (/[āēīōūȳ]/i.test(first)) chars[i] = first;
            }
            text = chars.join("");
        }
        parts.push({text, options, ambiguous});
        cursor = b;
    }
    parts.push({text: note.slice(cursor, end)});
    return parts;
}

class Review extends Modal {
    constructor(app, parts, apply, scope) {
        super(app);
        this.parts = parts;
        this.apply = apply;
        this.scopeLabel = scope;
    }
    onOpen() {
        const el = this.contentEl;
        this.titleEl.setText("Review macrons");
        const count = this.parts.reduce((n, p) => n + (p.ambiguous?.length || 0), 0);
        if (Platform.isMobile) {
            this.mobileReview(el, count);
        } else {
            this.desktopReview(el, count);
        }
        const actions = el.createDiv({cls: "modal-button-container"});
        actions.createEl("button", {text: "Cancel"}).onclick = () => this.close();
        actions.createEl("button", {text: "Apply", cls: "mod-cta"}).onclick = () => {
            this.close();
            this.apply();
        };
    }
    desktopReview(el, count) {
        el.createEl("p", {text: this.scopeLabel + " · " + count +
            (count === 1 ? " ambiguous vowel. " : " ambiguous vowels. ") +
            "Hover over amber vowels for readings. Click a vowel to toggle its macron."});
        const preview = el.createDiv({cls: "lm-preview"});
        for (const part of this.parts) {
            if (!part.options) {
                preview.appendText(part.text);
                continue;
            }
            const span = preview.createSpan();
            for (const match of part.text.matchAll(/\p{L}\p{M}*|./gu)) {
                const c = match[0];
                if (toggle(c) === c) {
                    span.appendText(c);
                    continue;
                }
                const vowel = span.createEl("button", {text: c, cls: "lm-vowel"});
                if (part.ambiguous.includes(match.index)) {
                    vowel.addClass("lm-ambiguous");
                    vowel.title = part.options.join(" · ");
                }
                vowel.onclick = () => {
                    vowel.textContent = toggle(vowel.textContent);
                    part.text = span.textContent;
                };
            }
        }
    }
    mobileReview(el, count) {
        el.addClass("lm-mobile");
        el.createDiv({cls: "lm-summary", text: this.scopeLabel + " · " + count +
            (count === 1 ? " ambiguous vowel" : " ambiguous vowels")});
        const preview = el.createDiv({cls: "lm-preview"});
        const panel = el.createDiv({cls: "lm-panel"});
        const hint = "Tap a word to adjust vowels or choose a reading.";
        let active;
        function renderWord(part, word) {
            word.empty();
            let start = 0;
            for (const i of part.ambiguous) {
                word.appendText(part.text.slice(start, i));
                word.createSpan({text: part.text[i], cls: "lm-ambiguous"});
                start = i + 1;
            }
            word.appendText(part.text.slice(start));
        }
        function select(part, word) {
            active?.removeClass("lm-current");
            active = word;
            word.addClass("lm-current");
            panel.empty();
            panel.scrollTop = 0;
            const controls = panel.createDiv({cls: "lm-letters"});
            const alternatives = panel.createDiv({cls: "lm-readings"});
            const refresh = () => {
                renderWord(part, word);
                controls.empty();
                for (const m of part.text.matchAll(/\p{L}\p{M}*|./gu)) {
                    const c = m[0];
                    const amber = part.ambiguous.includes(m.index);
                    if (toggle(c) === c) {
                        controls.appendText(c);
                        continue;
                    }
                    const button = controls.createEl("button", {text: c});
                    if (amber) button.addClass("lm-ambiguous");
                    button.onclick = () => {
                        part.text = part.text.slice(0, m.index) + toggle(c) +
                            part.text.slice(m.index + c.length);
                        refresh();
                    };
                }
            };
            refresh();
            if (part.options.length > 1) {
                for (const text of part.options) {
                    alternatives.createEl("button", {text}).onclick = () => {
                        part.text = text;
                        refresh();
                    };
                }
            }
            word.scrollIntoView({block: "nearest"});
        }
        // Render at most 100 words at a time. Edits live in parts across pages.
        const size = 200;
        const pages = Math.max(1, Math.ceil((this.parts.length - 1) / size));
        let page = 0;
        const nav = pages > 1 ? el.createDiv({cls: "lm-pages"}) : null;
        const show = () => {
            preview.empty();
            panel.setText(hint);
            active = null;
            const end = page === pages - 1 ? this.parts.length : (page + 1) * size;
            for (const part of this.parts.slice(page * size, end)) {
                if (!part.options || !/[aeiouyāēīōūȳ]/i.test(part.text.normalize("NFD"))) {
                    preview.appendText(part.text);
                    continue;
                }
                const word = preview.createEl("button", {cls: "lm-word"});
                renderWord(part, word);
                word.onclick = () => select(part, word);
            }
            preview.scrollTop = 0;
            if (nav) {
                nav.empty();
                const prev = nav.createEl("button", {text: "Previous"});
                nav.createSpan({text: (page + 1) + " / " + pages});
                const next = nav.createEl("button", {text: "Next"});
                prev.disabled = page === 0;
                next.disabled = page === pages - 1;
                prev.onclick = () => { page--; show(); };
                next.onclick = () => { page++; show(); };
            }
        };
        show();
    }
    onClose() { this.contentEl.empty(); }
}

module.exports = class LatinMacronizer extends Plugin {
    onload() {
        for (const remove of [false, true]) {
            const name = remove ? "Remove macrons" : "Add or adjust macrons";
            const run = (editor, view) => {
                const note = editor.getValue();
                const file = view.file;
                const selected = editor.somethingSelected();
                const start = selected ? editor.posToOffset(editor.getCursor("from")) : 0;
                const end = selected ? editor.posToOffset(editor.getCursor("to")) : note.length;
                if (start === end) return new Notice("The note is empty.");
                const parts = transform(note, start, end, remove);
                const apply = () => {
                    if (file !== view.file || note !== editor.getValue())
                        return new Notice("The note changed. Review it again.");
                    const result = parts.map(p => p.text).join("");
                    if (result !== note.slice(start, end)) {
                        editor.replaceRange(result, editor.offsetToPos(start), editor.offsetToPos(end));
                        if (selected)
                            editor.setSelection(editor.offsetToPos(start), editor.offsetToPos(start + result.length));
                    }
                    editor.focus();
                };
                if (remove) apply();
                else new Review(this.app, parts, apply, selected ? "Selection" : "Whole note").open();
            };
            this.addCommand({
                id: remove ? "remove" : "review", name,
                editorCallback: run
            });
        }
    }
};
