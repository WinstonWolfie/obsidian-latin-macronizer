const {Plugin, Modal, Notice} = require("obsidian");
const data = /*DICTIONARY*/;
let forms;

function readings(word) {
    if (!forms) {
        forms = new Map();
        for (const line of data.split("\n")) {
            const i = line.indexOf(" ");
            forms.set(line.slice(0, i), line.slice(i + 1));
        }
    }
    word = word.normalize().replace(/[āēīōūȳ]/gi, c => toggle(c, true));
    const key = word.toLowerCase().replace(/[āēīōūȳvj]/g, c =>
        "aeiouyui"["āēīōūȳvj".indexOf(c)]);
    let masks = forms.get(key);
    if (!masks && /(?:que|ve|ne)$/i.test(word))
        masks = forms.get(key.slice(0, key.endsWith("que") ? -3 : -2));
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
const tokens = /(?<![\s\S])---[ \t]*\r?\n[\s\S]*?^(?:---|\.\.\.)[ \t]*\r?$|^ {0,3}(```+|~~~+)[^\n]*\n[\s\S]*?(?:^ {0,3}\1[`~]*[ \t]*\r?$|(?![\s\S]))|(`+)[\s\S]*?\2|%%[\s\S]*?%%|<!--[\s\S]*?-->|<(script|style|pre|code)\b[^>]*>[\s\S]*?<\/\3\s*>|<(?:[^>"']|"[^"]*"|'[^']*')*>|\$\$[\s\S]*?\$\$|\$[^$\n]+\$|!?\[\[[^\]]*\]\]|!\[[^\]\n]*\]|\]\((?:[^()\n]|\([^()\n]*\))*\)|^ {0,3}\[[^\]\n]+\]:.*$|\]\[[^\]\n]*\]|(?:https?:\/\/|www\.)[^\s<>]+|[\w.+-]+@[\w.-]+|(?:#|\^)[\p{L}\p{M}\d_/-]+|&(?:#\w+|\w+);|(?<word>\p{L}[\p{L}\p{M}\d]*)/gimu;

function transform(note, start, end, remove) {
    const parts = [];
    let cursor = start;
    for (const m of note.matchAll(tokens)) {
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
        const actions = el.createDiv({cls: "modal-button-container"});
        actions.createEl("button", {text: "Cancel"}).onclick = () => this.close();
        actions.createEl("button", {text: "Apply", cls: "mod-cta"}).onclick = () => {
            this.close();
            this.apply();
        };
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
