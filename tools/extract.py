"""Build data/products.json and img/p/*.webp from the One Million PDF catalog.

Usage: python3 -I tools/extract.py <catalog.pdf> <raw_images_dir> <site_dir>
raw_images_dir is the output of `pdfimages -png -p <pdf> <dir>/i`.
"""
import hashlib
import json
import re
import subprocess
import sys
from pathlib import Path

from PIL import Image

PRICE_RE = re.compile(r"(\d{2,3})\.(\d{3})\s*[т₸]?")
DISCOUNT_RE = re.compile(r"-\s?(\d{1,2})%")
SIZES_RE = re.compile(r"\b\d{2}(?:\s*,+\s*\d{2})*\b")
COLOR_RE = re.compile(r"цвет:\s*(.+)", re.I)
RIGHT_COLUMN_START = 6
IMG_MAX = 900
TYPOS = {"Логнслив": "Лонгслив", "Шесрть": "Шерсть", "темно": "тёмно", "черный": "чёрный"}
DANGLING = ("из", "из плотного", "из костюмной", "мерсеризованного")
# Default noun for names that only state material or season ("Шерсть", "Демисезонная").
NOUN_BY_CATEGORY = {"outerwear": "Куртка", "jackets": "Пиджак", "coats": "Пальто"}

# (keyword in lowercase name, category slug) — first match wins.
CATEGORY_RULES = [
    ("жилет", "vests"), ("костюм", "suits"), ("водолаз", "turtlenecks"), ("кардиган", "cardigans"),
    ("пуловер", "pullovers"), ("джемпер", "pullovers"), ("свитер", "pullovers"),
    ("поло", "polo"), ("футбол", "tshirts"), ("лонгслив", "longsleeves"),
    ("джерси", "jersey"), ("рубаш", "shirts"), ("сорочк", "shirts"),
    ("пиджак", "jackets"), ("жилет", "vests"), ("брюк", "trousers"),
    ("джинс", "trousers"), ("пальто", "coats"), ("тренч", "coats"),
    ("куртк", "outerwear"), ("пуховик", "outerwear"), ("бомбер", "outerwear"),
    ("дублен", "outerwear"),
    ("лофер", "shoes"), ("кроссов", "shoes"), ("ботин", "shoes"), ("кед", "shoes"),
    ("туфл", "shoes"), ("мокасин", "shoes"), ("сапог", "shoes"),
]
SECTION_FALLBACK = [
    ("ВОДОЛАЗ", "turtlenecks"), ("КАРДИГАН", "cardigans"), ("ПОЛО", "polo"),
    ("ПУЛОВЕР", "pullovers"), ("ПИДЖАК", "jackets"), ("РУБАШК", "shirts"),
    ("ЛОНГСЛИВ", "longsleeves"), ("БРЮК", "trousers"), ("ВЕРХНЯЯ", "outerwear"),
    ("КУРТК", "outerwear"), ("ПАЛЬТО", "coats"), ("ЖИЛЕТ", "vests"),
    ("КОСТЮМ", "suits"), ("ФУТБОЛК", "polo"), ("ДЖЕРСИ", "jersey"), ("ОБУВЬ", "shoes"),
]

NAMED_COLORS = {
    "чёрный": (25, 25, 27), "графитовый": (60, 62, 66), "серый": (125, 128, 132),
    "светло-серый": (180, 182, 185), "белый": (238, 238, 235), "молочный": (228, 220, 200),
    "бежевый": (196, 172, 140), "песочный": (170, 145, 105), "коричневый": (95, 65, 45),
    "тёмно-коричневый": (60, 42, 32), "оливковый": (95, 95, 60), "хаки": (120, 115, 80),
    "зелёный": (40, 90, 60), "тёмно-синий": (30, 38, 62), "синий": (45, 70, 130),
    "голубой": (130, 160, 195), "бордовый": (100, 30, 40), "терракотовый": (160, 85, 60),
}


def page_texts(pdf: Path) -> list[str]:
    out = subprocess.run(["pdftotext", "-layout", str(pdf), "-"], capture_output=True, text=True, check=True)
    return out.stdout.split("\f")


def is_product_page(text: str) -> bool:
    return bool(PRICE_RE.search(text))


def right_chunks(text: str) -> list[str]:
    chunks = []
    for line in text.splitlines():
        for m in re.finditer(r"\S+(?: \S+)*", line):
            if m.start() >= RIGHT_COLUMN_START:
                chunks.append(m.group(0).strip())
    return chunks


def parse_sizes(text: str) -> list[str]:
    after = text.split("Размерный ряд", 1)
    if len(after) < 2:
        return []
    tail = PRICE_RE.sub(" ", after[1])
    m = SIZES_RE.search(tail)
    if not m:
        return []
    sizes = [s.strip() for s in m.group(0).split(",") if s.strip()]
    # "50,42,54" in the catalog is a typo for 52: a clothing run never jumps down 8.
    fixed = ["52" if s == "42" and any(int(x) >= 48 for x in sizes if x != "42") and int(sizes[0]) < 52 else s
             for s in sizes]
    return list(dict.fromkeys(fixed))


def fix_typos(value: str) -> str:
    for wrong, right in TYPOS.items():
        value = value.replace(wrong, right)
    return value


def parse_product(text: str) -> dict:
    text = fix_typos(text)
    prices = sorted({int(a) * 1000 + int(b) for a, b in PRICE_RE.findall(text)})
    price, old = prices[0], (prices[-1] if len(prices) > 1 else None)
    disc = DISCOUNT_RE.search(text)
    discount = int(disc.group(1)) if disc else (round((1 - price / old) * 100) if old else None)
    words = []
    color = None
    for chunk in right_chunks(text):
        clean = PRICE_RE.sub("", chunk).replace("SALE", "").strip()
        clean = DISCOUNT_RE.sub("", clean).strip()
        if not clean or clean == "-" or clean.startswith("Размерный ряд") or SIZES_RE.fullmatch(clean):
            continue
        cm = COLOR_RE.match(clean)
        if cm:
            color = cm.group(1).strip()
            continue
        words.append(clean)
    name = words.pop(0) if words else ""
    while words and name.endswith(DANGLING):
        name = f"{name} {words.pop(0)}"
    subtitle = " ".join(words)
    if "рост" in text:
        rost = re.search(r"рост\s*[\d\-–]+", text)
        if rost and rost.group(0) not in subtitle:
            subtitle = (subtitle + " " + rost.group(0)).strip()
    return {"name": name[:1].upper() + name[1:], "subtitle": subtitle, "price": price,
            "oldPrice": old, "discount": discount, "sizes": parse_sizes(text), "color": color}


def category_for(name: str, section: str) -> str:
    low = name.lower()
    for key, slug in CATEGORY_RULES:
        if key in low:
            return slug
    for key, slug in SECTION_FALLBACK:
        if key in section.upper():
            return slug
    return "other"


def page_cutouts(raw: Path, page: int) -> list[Image.Image]:
    """Images on a page that carry a soft mask (product cutouts), as RGBA."""
    files = sorted(raw.glob(f"i-{page:03d}-*.png"))
    result = []
    for i, f in enumerate(files):
        im = Image.open(f)
        if im.mode != "RGB" or i + 1 >= len(files):
            continue
        mask = Image.open(files[i + 1])
        if mask.mode == "L" and mask.size == im.size:
            rgba = im.convert("RGBA")
            rgba.putalpha(mask)
            result.append(rgba)
    return result


def page_photo(raw: Path, page: int) -> list[Image.Image]:
    """Fallback for a product shot without a mask: the largest non-background image."""
    files = [f for f in sorted(raw.glob(f"i-{page:03d}-*.png")) if Image.open(f).size != (450, 800)]
    files.sort(key=lambda f: Image.open(f).size[0] * Image.open(f).size[1], reverse=True)
    return [Image.open(files[0]).convert("RGBA")] if files else []


def name_with_noun(name: str, category: str) -> str:
    low = name.lower()
    if name and any(key in low for key, _ in CATEGORY_RULES):
        return name
    noun = NOUN_BY_CATEGORY.get(category, "")
    if not name:
        return noun or "Товар"
    return f"{noun} {low}" if noun else name


def same_model(a: dict, b: dict) -> bool:
    keys = ("name", "subtitle", "price", "oldPrice", "sizes", "color")
    return a["category"] == "shoes" and all(a[k] == b[k] for k in keys)


def trim(im: Image.Image) -> Image.Image:
    box = im.getchannel("A").point(lambda a: 255 if a > 12 else 0).getbbox()
    return im.crop(box) if box else im


def dominant_color(im: Image.Image) -> str:
    small = im.resize((60, 60))
    px = [(r, g, b) for r, g, b, a in small.getdata() if a > 200]
    if not px:
        return ""
    avg = tuple(sum(c[i] for c in px) / len(px) for i in range(3))
    return min(NAMED_COLORS, key=lambda n: sum((avg[i] - NAMED_COLORS[n][i]) ** 2 for i in range(3)))


def save_webp(im: Image.Image, path: Path) -> str:
    im = trim(im)
    im.thumbnail((IMG_MAX, IMG_MAX))
    path.parent.mkdir(parents=True, exist_ok=True)
    im.save(path, "WEBP", quality=82, method=6)
    return hashlib.md5(im.tobytes()).hexdigest()


def main(pdf: Path, raw: Path, site: Path) -> None:
    texts = page_texts(pdf)
    products, section, seen_text = [], "", None
    for idx, text in enumerate(texts):
        page = idx + 1
        flat = " ".join(text.split())
        if not flat:
            continue
        if not is_product_page(text):
            if len(flat) < 60:
                section = flat
            continue
        if flat == seen_text:  # shoe pages repeat the same card for zoom shots
            extra = page_cutouts(raw, page)
            if extra and products:
                p = products[-1]
                n = len(p["images"])
                rel = f"img/p/{p['id']}-{n}.webp"
                save_webp(extra[0], site / rel)
                p["images"].append(rel)
            continue
        seen_text = flat
        data = parse_product(text)
        cutouts = page_cutouts(raw, page) or page_photo(raw, page)
        if not cutouts:
            print(f"WARN no cutout on page {page}: {data['name']}", file=sys.stderr)
            continue
        category = category_for(data["name"], section)
        data["name"] = name_with_noun(data["name"], category)
        data["colorFromPhoto"] = data["color"] is None
        data["color"] = data["color"] or dominant_color(cutouts[0])
        if products and same_model({**data, "category": category}, products[-1]):
            p = products[-1]
            if len(p["images"]) < 3:
                rel = f"img/p/{p['id']}-{len(p['images'])}.webp"
                save_webp(cutouts[0], site / rel)
                p["images"].append(rel)
            continue
        pid = f"p{page:03d}"
        images = []
        for n, im in enumerate(cutouts[:3]):
            rel = f"img/p/{pid}-{n}.webp"
            save_webp(im, site / rel)
            images.append(rel)
        products.append({
            "id": pid, "page": page, "category": category,
            "isNew": "НОВИНК" in section.upper(), **data,
            "images": images,
        })
    out = site / "data" / "products.json"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(products, ensure_ascii=False, indent=1), encoding="utf-8")
    # Classic-script copy so the site also works when opened from disk (file://).
    (site / "data" / "products.js").write_text(
        "window.OM_PRODUCTS = " + json.dumps(products, ensure_ascii=False) + ";\n", encoding="utf-8")
    print(f"{len(products)} products -> {out}")


if __name__ == "__main__":
    main(Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3]))
