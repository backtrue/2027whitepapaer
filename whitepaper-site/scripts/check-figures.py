"""核對正式素材、向量圖、4K 輸出及 PDF 圖表與正文"""
import hashlib
import json
from pathlib import Path
import xml.etree.ElementTree as ET
import zipfile

import fitz
from PIL import Image, ImageChops, ImageDraw, ImageStat

ROOT = Path(__file__).resolve().parents[1]
EVIDENCE = ROOT / "evidence/figure-refresh"
SVG = "{http://www.w3.org/2000/svg}"
XLINK = "{http://www.w3.org/1999/xlink}"
sha = lambda data: hashlib.sha256(data).hexdigest()
manifest = json.loads((EVIDENCE / "manifest.json").read_text())
figures = json.loads((ROOT / "content/figures.json").read_text())
assert figures == manifest["figures"]
assert [i["number"] for i in figures] == list(range(1, 28))
archive_path = EVIDENCE / "2027_whitepaper_cards_v02.zip"
assert sha(archive_path.read_bytes()) == manifest["sourceSha256"]
original_pdf = fitz.open(EVIDENCE / "before/2027-marketing-whitepaper-v0.2.pdf")
pdf_path = ROOT / "public/downloads/2027-marketing-whitepaper-v0.2.pdf"
pdf = fitz.open(pdf_path)
assert len(pdf) == len(original_pdf) == 50
assert [p.get_text() for p in pdf] == [p.get_text() for p in original_pdf]
assert sha(pdf_path.read_bytes()) == manifest["pdf"]["sha256"]
assert all((i[2], i[3]) != (2048, 1280) for p in pdf for i in p.get_images())
results = []
with zipfile.ZipFile(archive_path) as archive:
    items = {i["publication_figure_number"]: i for i in json.loads(archive.read("圖卡索引.json")) if i["publication_figure_number"]}
    for entry in figures:
        number = entry["number"]
        item = items[number]
        assert item["id"] == entry["id"]
        source = archive.read("SVG/" + item["file"] + ".svg")
        assert sha(source) == entry["sourceSha256"]
        assert (ROOT / f"design/figure-sources-v0.2/figure-{number:02d}.svg").read_bytes() == source
        original = ET.fromstring(source)
        original_texts = original.findall(SVG + "text")
        path = ROOT / "public" / entry["src"].lstrip("/")
        svg_bytes = path.read_bytes()
        assert sha(svg_bytes) == entry["sha256"]
        svg = ET.fromstring(svg_bytes)
        assert svg.attrib["viewBox"] == original.attrib["viewBox"] == "0 0 1600 1000"
        assert {e.tag.removeprefix(SVG) for e in svg.iter()} <= {"svg", "title", "desc", "metadata", "defs", "path", "g", "use", "rect", "line", "polygon"}
        metadata = json.loads(svg.find(SVG + "metadata").text)
        assert metadata["text"] == entry["text"] == [e.text or "" for e in original_texts]
        assert metadata["source"] == item["id"]
        # 原圖的圖形、箭頭與色彩逐項核對
        shapes = lambda root: [(e.tag, e.attrib) for e in root if e.tag in {SVG + "rect", SVG + "line", SVG + "polygon"}]
        assert shapes(svg) == shapes(original)
        groups = svg.findall(SVG + "g")
        assert len(groups) == len(original_texts)
        ids = {e.attrib["id"] for e in svg.find(SVG + "defs")}
        for group, text in zip(groups, original_texts):
            assert group.attrib["aria-label"] == (text.text or "")
            assert group.attrib["fill"] == text.attrib.get("fill", "#173749")
            weight = 700 if int(text.attrib.get("font-weight", "400")) >= 600 else 400
            glyphs = [f"#glyph-{weight}-{ord(c):x}" for c in text.text or ""]
            assert [e.attrib["href"] for e in group] == glyphs
        for element in svg.iter():
            for attr, value in element.attrib.items():
                if attr in {"href", XLINK + "href"}:
                    assert value.startswith("#") and value[1:] in ids
        png_path = ROOT / f"outputs/figures-clear/figure-{number:02d}.png"
        with Image.open(png_path) as png:
            assert png.size == (4000, 2500)
        # 直接比較 PDF 的實際圖表區域與同張向量圖渲染
        vector = fitz.open(stream=svg_bytes, filetype="svg")
        rect = fitz.Rect(entry["pdfRect"])
        page = pdf[entry["pdfPage"] - 1]
        assert any(tuple(rect) == tuple(r) for i in original_pdf[entry["pdfPage"] - 1].get_images() if (i[2], i[3]) == (2048, 1280) for r in original_pdf[entry["pdfPage"] - 1].get_image_rects(i[0]))
        clip = page.get_pixmap(matrix=fitz.Matrix(1600 / rect.width, 1600 / rect.width), clip=rect, alpha=False)
        rendered = vector[0].get_pixmap(alpha=False)
        actual = Image.frombytes("RGB", (clip.width, clip.height), clip.samples)
        expected = Image.frombytes("RGB", (rendered.width, rendered.height), rendered.samples).resize(actual.size, Image.Resampling.LANCZOS)
        difference = sum(ImageStat.Stat(ImageChops.difference(actual, expected)).mean) / 3
        assert difference < 6, (number, difference)
        results.append({"number": number, "source": item["id"], "textRuns": len(original_texts), "vectorOnly": True, "png": [4000, 2500], "pdfPage": entry["pdfPage"], "pdfRenderMeanDifference": round(difference, 3)})
        print(f"圖 {number:02d} 素材／文字／圖形／4K／PDF 一致，渲染平均差 {difference:.3f}")

for start in range(1, 28, 3):
    sheet = Image.new("RGB", (1200, 2340), "#e8eeec")
    draw = ImageDraw.Draw(sheet)
    for row, number in enumerate(range(start, min(start + 3, 28))):
        image = Image.open(ROOT / f"outputs/figures-clear/figure-{number:02d}.png")
        image.thumbnail((1200, 750), Image.Resampling.LANCZOS)
        draw.text((16, row * 780 + 7), f"Figure {number:02d}", fill="black")
        sheet.paste(image, (0, row * 780 + 30))
    sheet.save(EVIDENCE / f"review-{start:02d}-{min(start + 2, 27):02d}.png")

(EVIDENCE / "verification.json").write_text(json.dumps({"figures": results, "total": 27, "sourceTextAndShapesPreserved": True, "pdf": {"pages": 50, "bodyTextPreserved": True, "vectorFigures": 27, "sha256": sha(pdf_path.read_bytes())}}, ensure_ascii=False, indent=2) + "\n")
print("27 張清晰圖、PDF 及 50 頁正文核對通過")
