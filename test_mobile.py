"""Touch tests for the generated plugin using a minimal Obsidian DOM adapter."""
from playwright.sync_api import sync_playwright

adapter = """
const module = {}, commands = [];
const proto = HTMLElement.prototype;
proto.createEl = function(tag, opts = {}) {
    const child = document.createElement(tag);
    child.textContent = opts.text || "";
    child.className = opts.cls || "";
    this.append(child);
    return child;
};
proto.createSpan = function(opts) { return this.createEl("span", opts); };
proto.createDiv = function(opts) { return this.createEl("div", opts); };
proto.empty = function() { this.replaceChildren(); };
proto.appendText = function(t) { this.append(t); };
proto.addClass = function(c) { this.classList.add(c); };
proto.removeClass = function(c) { this.classList.remove(c); };
proto.setText = function(t) { this.textContent = t; };
const require = () => ({
    Platform: {isMobile: true},
    Modal: class {
        open() {
            this.titleEl = document.body.createEl("h3");
            this.contentEl = document.body.createDiv();
            this.onOpen();
        }
        close() { this.onClose(); document.body.empty(); }
    },
    Plugin: class { addCommand(c) { commands.push(c); } },
    Notice: class { constructor(message) { window.notice = message; } }
});
let note;
function review(text, from=0, to=text.length) {
    note = text;
    commands[0].editorCallback({
        getValue: () => note, somethingSelected: () => from !== 0 || to !== text.length,
        getCursor: side => side === "from" ? from : to,
        posToOffset: n => n, offsetToPos: n => n, focus() {}, setSelection() {},
        replaceRange(value,a,b) { note = note.slice(0,a) + value + note.slice(b); }
    }, {});
}
"""
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    for width, height in [(320, 568), (390, 844), (844, 390)]:
        page = browser.new_page(viewport=dict(width=width, height=height),
                                is_mobile=True, has_touch=True, offline=True)
        page.set_default_timeout(3000)
        page.set_content('<meta name="viewport" content="width=device-width">'
                         '<style>body{--font-text:serif;margin:16px}</style>')
        page.add_style_tag(path="styles.css")
        page.add_script_tag(content=adapter)
        page.add_script_tag(path="main.js")
        page.evaluate("new module.exports().onload()")
        page.evaluate('review("divina ".repeat(101))')
        words = page.locator(".lm-word")
        assert words.count() == 100
        words.first.tap()
        assert words.first.locator(".lm-ambiguous").inner_text() == "a"
        assert page.locator(".lm-letters button").last.bounding_box()["height"] >= 44
        page.locator(".lm-letters button").last.tap()
        assert words.first.inner_text() == "dīvīnā"
        assert page.evaluate("document.body.scrollWidth <= innerWidth")
        page.get_by_text("Next", exact=True).tap()
        assert words.count() == 1
        words.first.tap()
        page.locator(".lm-readings button").last.tap()
        page.get_by_text("Previous", exact=True).tap()
        assert words.first.inner_text() == "dīvīnā"
        page.get_by_text("Apply", exact=True).tap()
        assert page.evaluate("note") == "dīvīnā " + "dīvīna " * 99 + "dīvīnā "
        page.evaluate('review("amo xyzzy amo",4,9)')
        words.first.tap()
        page.locator(".lm-letters button").last.tap()
        page.get_by_text("Cancel", exact=True).tap()
        assert page.evaluate("note") == "amo xyzzy amo"
        page.evaluate('review("amo divina amo",4,10)')
        page.get_by_text("Apply", exact=True).tap()
        assert page.evaluate("note") == "amo dīvīna amo"
        page.evaluate('review("amo"); note = "new text"')
        page.get_by_text("Apply", exact=True).tap()
        assert page.evaluate("note") == "new text" and page.evaluate("window.notice")
        page.close()
        print(width, height, "passed")
    browser.close()
