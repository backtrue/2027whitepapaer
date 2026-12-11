"""依 v0.2 可編輯來源重新輸出 27 張向量圖、4K 圖與同版清晰 PDF"""
import argparse
import hashlib
import json
from pathlib import Path
import shutil
import xml.etree.ElementTree as ET
import zipfile

import fitz
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[1]
SVG = "http://www.w3.org/2000/svg"
XLINK = "http://www.w3.org/1999/xlink"
ET.register_namespace("", SVG)
ET.register_namespace("xlink", XLINK)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def write_json(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n")


def build_svg(source, item, fonts):
    root = ET.fromstring(source)
    if root.tag != f"{{{SVG}}}svg":
        raise ValueError("SVG 根節點待確認")
    if any(e.tag.split("}")[-1] not in {"svg", "rect", "text", "line", "polygon"} for e in root.iter()):
        raise ValueError("來源 SVG 元素待確認")
    text_nodes = list(root.findall(f"{{{SVG}}}text"))
    text_content = [e.text or "" for e in text_nodes]
    definitions = ET.Element(f"{{{SVG}}}defs")
    used = set()
    for node in text_nodes:
        value = node.text or ""
        weight = 700 if int(node.attrib.get("font-weight", "400")) >= 600 else 400
        font = fonts[weight]
        glyphs = [font["cmap"][ord(c)] for c in value]
        size = float(node.attrib["font-size"])
        scale = size / font["units"]
        width = sum(font["metrics"][g][0] for g in glyphs) * scale
        x, y = float(node.attrib["x"]), float(node.attrib["y"])
        anchor = node.attrib.get("text-anchor", "start")
        if anchor == "middle":
            x -= width / 2
        elif anchor == "end":
            x -= width
        group = ET.Element(f"{{{SVG}}}g", {
            "transform": f"translate({x:.6f} {y:.6f}) scale({scale:.9f} {-scale:.9f})",
            "fill": node.attrib.get("fill", "#173749"),
            "aria-label": value,
        })
        position = 0
        for character, name in zip(value, glyphs):
            glyph_id = f"glyph-{weight}-{ord(character):x}"
            if glyph_id not in used:
                pen = SVGPathPen(font["glyphs"], ntos=lambda n: str(round(n, 3)))
                font["glyphs"][name].draw(pen)
                ET.SubElement(definitions, f"{{{SVG}}}path", {"id": glyph_id, "d": pen.getCommands()})
                used.add(glyph_id)
            ET.SubElement(group, f"{{{SVG}}}use", {"href": "#" + glyph_id,
                f"{{{XLINK}}}href": "#" + glyph_id, "x": str(position)})
            position += font["metrics"][name][0]
        index = list(root).index(node)
        root.remove(node)
        root.insert(index, group)
    root.insert(0, definitions)
    title = ET.Element(f"{{{SVG}}}title", {"id": "figure-title"})
    title.text = f"圖 {item['publication_figure_number']}｜{item['title']}"
    description = ET.Element(f"{{{SVG}}}desc", {"id": "figure-description"})
    description.text = item["alt"]
    metadata = ET.Element(f"{{{SVG}}}metadata")
    metadata.text = json.dumps({"source": item["id"], "version": "v0.2",
        "text": text_content}, ensure_ascii=False)
    root.insert(0, metadata)
    root.insert(0, description)
    root.insert(0, title)
    root.set("role", "img")
    root.set("aria-labelledby", "figure-title figure-description")
    result = ET.tostring(root, encoding="utf-8", xml_declaration=True)
    return result, text_content


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--source", type=Path, default=ROOT / "evidence/figure-refresh/2027_whitepaper_cards_v02.zip")
    parser.add_argument("--regular", type=Path, default=Path.home() / "Library/Fonts/NotoSansTC-Regular.otf")
    parser.add_argument("--bold", type=Path, default=Path.home() / "Library/Fonts/NotoSansTC-Bold.otf")
    args = parser.parse_args()
    evidence = ROOT / "evidence/figure-refresh"
    before = evidence / "before"
    before.mkdir(parents=True, exist_ok=True)
    source_dir = ROOT / "design/figure-sources-v0.2"
    source_dir.mkdir(parents=True, exist_ok=True)
    exports = ROOT / "outputs/figures-clear"
    exports.mkdir(parents=True, exist_ok=True)
    pdf_path = ROOT / "public/downloads/2027-marketing-whitepaper-v0.2.pdf"
    baseline_pdf = before / pdf_path.name
    if not baseline_pdf.exists():
        shutil.copy2(pdf_path, baseline_pdf)
    for path in (ROOT / "public/figures").glob("*.webp"):
        destination = before / "figures" / path.name
        destination.parent.mkdir(exist_ok=True)
        if not destination.exists():
            shutil.copy2(path, destination)
    fonts = {}
    for weight, path in [(400, args.regular), (700, args.bold)]:
        font = TTFont(path)
        fonts[weight] = {"font": font, "glyphs": font.getGlyphSet(), "cmap": font.getBestCmap(),
            "metrics": font["hmtx"].metrics, "units": font["head"].unitsPerEm,
            "name": font["name"].getDebugName(1), "sha256": digest(path.read_bytes())}
    with zipfile.ZipFile(args.source) as archive:
        index = json.loads(archive.read("圖卡索引.json"))
        items = sorted((i for i in index if i["publication_figure_number"]), key=lambda i: i["publication_figure_number"])
        if [i["publication_figure_number"] for i in items] != list(range(1, 28)):
            raise ValueError("正文圖號待確認")
        manifest = []
        vector_pdfs = []
        for item in items:
            number = item["publication_figure_number"]
            source = archive.read("SVG/" + item["file"] + ".svg")
            filename = f"figure-{number:02d}.svg"
            (source_dir / filename).write_bytes(source)
            svg, words = build_svg(source, item, fonts)
            (ROOT / "public/figures" / filename).write_bytes(svg)
            vector = fitz.open(stream=svg, filetype="svg")
            vector_pdf = vector.convert_to_pdf()
            vector_pdfs.append(vector_pdf)
            export_pdf = fitz.open(stream=vector_pdf, filetype="pdf")
            page = export_pdf[0]
            zoom = 4000 / page.rect.width
            page.get_pixmap(matrix=fitz.Matrix(zoom, zoom), alpha=False).save(exports / filename.replace(".svg", ".png"))
            manifest.append({"number": number, "id": item["id"], "title": item["title"],
                "alt": item["alt"], "sourceFilename": item["file"] + ".svg", "src": "/figures/" + filename,
                "sourceSha256": digest(source), "sha256": digest(svg), "text": words,
                "width": 1600, "height": 1000, "pngWidth": 4000, "pngHeight": 2500})
            print(f"圖 {number:02d} {item['id']} 向量與 4K 圖完成", flush=True)
    document = fitz.open(baseline_pdf)
    baseline_text = [page.get_text() for page in document]
    targets = []
    for page_index, page in enumerate(document):
        for image in page.get_images(full=True):
            if image[2] == 2048 and image[3] == 1280:
                rects = page.get_image_rects(image[0])
                if len(rects) != 1:
                    raise ValueError("PDF 圖表位置待確認")
                targets.append((page_index, image[0], rects[0]))
    if len(targets) != 27:
        raise ValueError("PDF 圖表數量待確認")
    placeholder = fitz.Pixmap(fitz.csRGB, fitz.IRect(0, 0, 1, 1), True)
    placeholder.clear_with(0)
    for entry, vector_pdf, (page_index, xref, rect) in zip(manifest, vector_pdfs, targets):
        page = document[page_index]
        page.replace_image(xref, pixmap=placeholder)
        source_pdf = fitz.open(stream=vector_pdf, filetype="pdf")
        page.show_pdf_page(rect, source_pdf, keep_proportion=False, overlay=True)
        entry["pdfPage"] = page_index + 1
        entry["pdfRect"] = list(rect)
    if baseline_text != [page.get_text() for page in document] or len(document) != 50:
        raise ValueError("PDF 原正文或頁數有差異")
    document.save(pdf_path, garbage=4, deflate=True)
    final_pdf = fitz.open(pdf_path)
    if baseline_text != [page.get_text() for page in final_pdf]:
        raise ValueError("清晰 PDF 正文核對有差異")
    write_json(ROOT / "content/figures.json", manifest)
    write_json(evidence / "manifest.json", {"source": "https://drive.google.com/file/d/1Y6Vmx5EO_CEWMV8WnDU3oNMEK4CMU5e4/view",
        "sourceSha256": digest(args.source.read_bytes()), "figures": manifest,
        "fonts": [{"weight": weight, "name": font["name"], "sha256": font["sha256"]} for weight, font in fonts.items()],
        "pdf": {"pages": len(final_pdf), "bodyTextPreserved": True, "vectorFigures": 27,
            "originalSha256": digest(baseline_pdf.read_bytes()), "sha256": digest(pdf_path.read_bytes()),
            "bytes": pdf_path.stat().st_size}})
    with zipfile.ZipFile(exports / "2027-whitepaper-figures-clear.zip", "w", zipfile.ZIP_DEFLATED) as package:
        for item in manifest:
            stem = f"figure-{item['number']:02d}"
            package.write(ROOT / "public/figures" / (stem + ".svg"), "SVG/" + stem + ".svg")
            package.write(exports / (stem + ".png"), "PNG/" + stem + ".png")
            package.write(source_dir / (stem + ".svg"), "可編輯來源/" + stem + ".svg")
    print("27 張圖、4K 圖檔、清晰 PDF 與原文核對完成")


if __name__ == "__main__":
    main()
