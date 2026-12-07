"""Compare complete PNG and lossless WebP files made with stock Pillow, and recover RGB."""
from pathlib import Path
import io, json, hashlib
from PIL import Image, __version__, features
HERE = Path(__file__).resolve().parent
PHOTOS = HERE.parent / "photos"

def main():
    photos = json.loads((PHOTOS / "manifest.json").read_text())["clips"]
    rows = []
    for entry in photos:
        pixels = (PHOTOS / entry["rgb"]).read_bytes()
        assert hashlib.sha256(pixels).hexdigest() == entry["sha256"]
        size = entry["width"],entry["height"]
        img = Image.frombytes("RGB",size,pixels)
        row = {"id":entry["id"]}
        for fmt, options in [("PNG",{"optimize":True}),("WEBP",{"lossless":True,"method":6,"quality":100})]:
            candidates=[img]
            # Permit a standard grayscale PNG when every input pixel is neutral.
            gray=img.convert("L")
            if gray.convert("RGB").tobytes()==pixels: candidates.append(gray)
            smallest=None
            for candidate in candidates:
                out=io.BytesIO()
                candidate.save(out,fmt,**options)
                packet=out.getvalue()
                decoded=Image.open(io.BytesIO(packet))
                assert decoded.size==size and decoded.convert("RGB").tobytes()==pixels
                if smallest is None or len(packet)<len(smallest): smallest=packet
            row[fmt.lower()+"Bytes"]=len(smallest)
            row[fmt.lower()+"Sha256"]=hashlib.sha256(smallest).hexdigest()
        rows.append(row)
    report={"implementation":"Pillow "+__version__,"zlib":features.version("zlib"),"webp":features.version("webp"),"clips":rows}
    (HERE/"conventional.json").write_text(json.dumps(report,indent=2)+"\n")
    print(json.dumps(report))
if __name__=="__main__": main()
