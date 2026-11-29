import base64, re, sys, pathlib
B = pathlib.Path(sys.argv[1]); IMG = B.parent / "img"; OUT = B.parent / "elearn" / "index_en.html"
html = "".join((B / f).read_text() for f in ["p1_head.html","p2_home.html","p3_m0_m3.html","p4_m4_m7.html","p5_m8_m11.html","p6_teacher_final.html"])
js = (B / "p7_data.js").read_text() + (B / "p8_app.js").read_text()
html += '\n<script src="widgets_en.js"></script>\n<script>\n(function(){\n' + js + '\n})();\n</script>\n'
def sub(m):
    f = IMG / m.group(1); mime = "image/jpeg" if f.suffix == ".jpg" else "image/png"
    return "data:%s;base64,%s" % (mime, base64.b64encode(f.read_bytes()).decode())
html = re.sub(r"\{\{IMG:([\w.-]+)\}\}", sub, html)
OUT.parent.mkdir(exist_ok=True); OUT.write_text(html); print(OUT, len(html.encode()))
