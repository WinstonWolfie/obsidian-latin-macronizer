import json
import sqlite3
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

root = Path(__file__).resolve().parent
database = root.parent / "anki-latin-macronizer" / "latin.db"
with sqlite3.connect(database.as_uri() + "?mode=ro", uri=True) as db:
    rows = list(db.execute("SELECT word, masks FROM forms ORDER BY word"))
data = "\n".join(word + " " + masks for word, masks in rows)
source = (root / "plugin.js").read_text(encoding="utf8")
(root / "main.js").write_text(source.replace("/*DICTIONARY*/", json.dumps(data)), encoding="utf8")
with ZipFile(root / "latin-macronizer.zip", "w", ZIP_DEFLATED) as archive:
    for name in ("main.js", "styles.css", "manifest.json", "LICENSE", "README.md"):
        archive.write(root / name, "latin-macronizer/" + name)
print(len(rows), "forms")
