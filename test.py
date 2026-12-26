from pathlib import Path
import quickjs

ctx = quickjs.Context()
ctx.eval("""
const module = {}, commands = [], buttons = [];
class Element {
    setText() {}
    appendText() {}
    addClass(name) { this.cls = name; }
    empty() {}
    createDiv() { return new Element(); }
    createSpan() { return new Element(); }
    createEl(tag, options) {
        const el = new Element();
        if (tag === "button") buttons.push({text: options.text, el});
        return el;
    }
}
class MockModal {
    constructor() {
        this.scope = {};
        this.contentEl = this.titleEl = new Element();
    }
    open() {
        // Obsidian's keymap assigns the active window before calling onOpen.
        this.scope.win = {};
        this.onOpen();
    }
    close() { this.onClose(); }
}
const require = () => ({Plugin:class { registerEvent() {} addCommand(c) { commands.push(c); } }, Platform: {isMobile: false}, Modal: MockModal});
""")
ctx.eval(Path("main.js").read_text(encoding="utf8"))
ctx.eval(r"""
function check(actual, expected) {
    if (actual !== expected) throw Error(JSON.stringify({actual, expected}));
}
function result(s, remove=false, start=0, end=s.length) {
    return transform(s,start,end,remove).map(p=>p.text).join("");
}
check(result("Mala amo. AMO, Amīcus! xyzzy"), "Mala amō. AMŌ, Amīcus! xyzzy");
check(result("---\n---\namo\n---\namo"), "---\n---\namō\n---\namō");
check(result("amo\n---\namo"), "amō\n---\namō");
for (const row of data.split("\n")) {
    const [word, mask] = row.split(" ");
    check(lookup(word), mask);
}
check(readings("Roma").includes("Rōmā"), true);
check(result("ĀĒĪŌŪȲ āēīōūȳ Vj",true),"AEIOUY aeiouy Vj");
check(result("a\u0304 ē\u0301 ǖ α\u0304",true),"a é ü α\u0304");
check(toggle("ǖ"), "ü");
check(toggle("a"), "ā");
check(result("**amo** [amo](amo) <b title='amo'>amo</b>"), "**amō** [amō](amo) <b title='amo'>amō</b>");
for (const w of ["amo","amō"]) {
    const s = "---\ntitle: WORD\n---\n~~~js\nWORD\n~~~\n`WORD` [[WORD]] #WORD $WORD$ https://WORD.org %%WORD%%".replaceAll("WORD",w);
    check(result(s,w==="amō"),s);
    check(result(s,true,11,14),w);
}
check(result("abc amo def",false,4,7),"amō");
const plugin = new module.exports();
plugin.app = {workspace: {on() {throw Error("Unexpected event registration");}}};
plugin.onload();
check(commands.length, 2);
check(result("divine DIVINA divinā Roma divinus"), "dīvīne DĪVĪNA dīvīnā Rōma dīvīnus");
check(transform("Mala",0,4,false)[1].ambiguous.join(), "1,3");
let note = "divina";
const editor = {
    getValue: () => note, somethingSelected: () => false,
    offsetToPos: n => n, focus() {},
    replaceRange(text, a, b) { note = note.slice(0,a) + text + note.slice(b); }
};
commands[0].editorCallback(editor, {});
check(note, "divina");
buttons.find(b => b.text === "Apply").el.onclick();
check(note, "dīvīna");
const amber = buttons.filter(b => b.el.cls === "lm-ambiguous");
check(amber.length, 1);
check(amber[0].text, "a");
check(amber[0].el.title, "dīvīna · dīvīnā");
commands[1].editorCallback(editor, {});
check(note, "divina");
check(commands.some(c => "hotkeys" in c), false);
""")
print("Plugin tests passed")
