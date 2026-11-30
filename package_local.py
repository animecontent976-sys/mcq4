"""Build a single-file Orbit app for local servers that serve only one HTML file."""

import base64
import hashlib
from pathlib import Path
import re
from zipfile import ZIP_DEFLATED, ZipFile


ROOT = Path(__file__).resolve().parent


def build():
    assets = ROOT / "www"
    page = (assets / "index.html").read_text()
    scripts = []
    for name in ["importer.js", "store.js", "app.js"]:
        code = (assets / name).read_text()
        # An HTML parser recognizes script end tags even inside JavaScript strings.
        code = re.sub(r"</script", r"<\\/script", code, flags=re.I)
        scripts.append(code)
    hashes = [
        "'sha256-" + base64.b64encode(hashlib.sha256(code.encode()).digest()).decode() + "'"
        for code in scripts
    ]
    page = page.replace("script-src 'self';", "script-src 'self' " + " ".join(hashes) + ";")
    page = re.sub(r'  <script src="[^"]+" defer></script>\n', "", page)
    page = re.sub(r'  <link rel="(?:manifest|icon|apple-touch-icon)"[^>]+>\n', "", page)
    css = (assets / "styles.css").read_text()
    page = page.replace('  <link rel="stylesheet" href="styles.css">', "<style>" + css + "</style>")
    page = page.replace("</body>", "\n".join("<script>" + code + "</script>" for code in scripts) + "\n</body>")
    output = ROOT / "orbit-local.html"
    output.write_text(page)
    with ZipFile(ROOT / "orbit-local-web.zip", "w", ZIP_DEFLATED) as archive:
        archive.writestr("index.html", page)
        archive.writestr(
            "LOCAL-HOSTING.txt",
            "Serve index.html using your iPad HTTP-server app, then open its address in Safari.\n"
            "All app styles and scripts are embedded; no other app files are needed.\n"
            "Use the same host and port each time to keep access to your progress.\n"
            "Import your own banks. Remote media and protected video support are not included.\n",
        )
    print(f"Built {output.name} and orbit-local-web.zip")


if __name__ == "__main__":
    build()
