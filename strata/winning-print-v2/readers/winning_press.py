"""Independent implementation of trenches/press/winning-print/2, from its definition file only.

Usage: python3 -I winning_press.py DEFINITION_TXT [LEGACY_JSON]
"""
import hashlib, json, re, sys
from Crypto.Hash import keccak

class PressError(Exception): pass
class InvalidRecipe(PressError): pass
class UnknownInkOrCut(PressError): pass

def load_definition(path):
    raw = open(path, "rb").read()
    assert raw.endswith(b"\n") and not raw.startswith(b"\xef\xbb\xbf")
    lines = raw.decode("utf-8").split("\n")[:-1]
    start = lines.index("6. Exact constants and templates") + 1
    table = {}
    for ln in lines[start:]:
        k, v = ln.split("=", 1)                    # value runs from after the first '=' to LF
        assert k not in table, k
        table[k] = v
    meta = dict(l.split("=", 1) for l in lines[1:8])
    return raw, meta, table

PH = re.compile(r"\{([a-z]+)\}")
def fill(template, **vals):
    """Positional substitution on the TEMPLATE only, so inserted bytes are never rescanned."""
    out, pos = [], 0
    for m in PH.finditer(template):
        out.append(template[pos:m.start()]); out.append(vals[m.group(1)]); pos = m.end()
    out.append(template[pos:])
    return "".join(out)

def num(n): return str(n)  # unsigned decimal, no padding; 0 -> "0"

def render(recipe: bytes, T) -> bytes:
    n = len(recipe)
    if not (3 <= n <= 567) or recipe[0] != 2: raise InvalidRecipe("header")
    paper_i, count = recipe[1], recipe[2]
    if not (1 <= count <= 12): raise InvalidRecipe("count")
    if f"paper.{paper_i}" not in T: raise UnknownInkOrCut("paper")
    out = [T["sheet"], fill(T["background"], paper=T[f"paper.{paper_i}"]), T["ticks"]]
    cur, text_count, boxes = 3, 0, []
    for _ in range(count):
        if n - cur < 7: raise InvalidRecipe("short layer header")
        tag, arg, ink_i, x, y, w, h = recipe[cur:cur + 7]; cur += 7
        if not (w > 0 and x + w <= 240): raise InvalidRecipe("width")
        if f"ink.{ink_i}" not in T: raise UnknownInkOrCut("ink")
        ink = T[f"ink.{ink_i}"]
        if tag == 3:
            size, L = arg, h
            if not (7 <= size <= 32 and 1 <= L <= 40 and n - cur >= L and 5 * w >= 2 * size * L):
                raise InvalidRecipe("lettering bounds")
            txt = recipe[cur:cur + L]; cur += L
            if any(b < 32 or b > 126 or b in (38, 60, 62) for b in txt) or not any(b > 32 for b in txt):
                raise InvalidRecipe("lettering bytes")
            text_count += 1
            out.append(fill(T["text"], x=num(x), baseline=num(y + size), ink=ink, size=num(size),
                            width=num(w), lettering=txt.decode("ascii")))
            box, is_text = (x, y, w, size + 3), True
        else:
            if tag not in (1, 2, 4, 5, 6, 7) or h == 0: raise InvalidRecipe("cut tag/height")
            if arg == 0: raise UnknownInkOrCut("block 0")
            if arg > 64: raise InvalidRecipe("block > 64")
            scale, offset, clip = {1: ("fullScale", "empty", "empty"), 2: ("fullScale", "empty", "empty"),
                                   4: ("halfScale", "empty", "clipLeft"), 5: ("halfScale", "empty", "clipLeft"),
                                   6: ("halfScale", "rightOffset", "clipRight"), 7: ("halfScale", "rightOffset", "clipRight")}[tag]
            flip = "mirror" if tag in (2, 5, 7) else "empty"
            out.append(fill(T["cutTemplate"], x=num(x), y=num(y), w=num(w), h=num(h), scale=T[scale],
                            offset=T[offset], clip=T[clip], ink=ink, flip=T[flip], block=T[f"block.{arg}"]))
            box, is_text = (x, y, w, h), False
        bx, by, bw, bh = box
        if by + bh > 240: raise InvalidRecipe("bottom edge")
        for (px, py, pw, ph, pt) in boxes:
            if (is_text or pt) and bx < px + pw and px < bx + bw and by < py + ph and py < by + bh:
                raise InvalidRecipe("text overlap")
        boxes.append((bx, by, bw, bh, is_text))
    if cur != n or not (0 < text_count < count): raise InvalidRecipe("completion")
    out.append(T["footer"])
    return "".join(out).encode("ascii")

def main(defpath, legacy=None):
    raw, meta, T = load_definition(defpath)
    print("definition", meta["key"], "S(file) =", hashlib.sha256(raw).hexdigest())
    print("tables:", sum(k.startswith("block.") for k in T), "blocks,",
          sum(k.startswith("ink.") for k in T), "inks,", sum(k.startswith("paper.") for k in T), "papers")
    lines = raw.decode().split("\n")
    rhex = next(l for l in lines if l.startswith("recipeHex=")).split("=", 1)[1]
    exp_len = int(next(l for l in lines if l.startswith("expectedSectionLength=")).split("=", 1)[1])
    exp_sha = next(l for l in lines if l.startswith("expectedSectionSha256=")).split("=", 1)[1]
    recipe = bytes.fromhex(rhex[2:])
    svg = render(recipe, T)
    ok = len(svg) == exp_len and "0x" + hashlib.sha256(svg).hexdigest() == exp_sha
    print(f"[{'PASS' if ok else 'FAIL'}] Captionist recipe ({len(recipe)} B) -> {len(svg)} B, sha256 0x{hashlib.sha256(svg).hexdigest()}")
    open("captionist-0852.regenerated.svg", "wb").write(svg)
    if legacy:
        d = json.load(open(legacy))
        print(f"[{'PASS' if d['layer']['recipe'] == rhex else 'FAIL'}] recipe in definition == legacy layer.recipe")
        print(f"[{'PASS' if '0x'+hashlib.sha256(svg).hexdigest() == d['layer']['sectionSha256'] else 'FAIL'}] SVG == legacy sectionSha256")
    for e in ("InvalidRecipe()", "UnknownInkOrCut()"):
        k = keccak.new(digest_bits=256); k.update(e.encode()); print("selector", e, "0x" + k.hexdigest()[:8])
    return 0 if ok else 1

if __name__ == "__main__":
    sys.exit(main(*sys.argv[1:]))
