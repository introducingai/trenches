"""Encode and decode each complete animation using established lossless file formats."""
import argparse
import base64
import hashlib
import io
import json
from pathlib import Path
from PIL import Image, features, __version__ as pillow_version

def measure(source, fmt, directory=None):
    width, height = source["size"]
    frames = source["frames"]
    delay = 1000 // source["fps"]
    if delay * source["fps"] != 1000:
        raise ValueError("This timing requires fractional milliseconds")
    evidence = []
    for clip in source["clips"]:
        raw = base64.b64decode(clip["rgbaBase64"], validate=True)
        n = width * height * 4
        assert len(raw) == frames * n
        images = [Image.frombytes("RGBA", (width, height), raw[i*n:(i+1)*n]) for i in range(frames)]
        options = {"compress_level":9, "optimize":True} if fmt == "PNG" else {"lossless":True, "quality":100, "method":6, "minimize_size":True}
        def pack(frameset, extra=None):
            stream = io.BytesIO()
            frameset[0].save(stream, format=fmt, save_all=True, append_images=frameset[1:], duration=delay,
                             loop=0, **options, **(extra or {}))
            return stream.getvalue()
        encoded = pack(images)
        setting = "RGBA"
        if fmt == "PNG":
            # Use a single common palette for all frames, matching the specialized profile.
            colors = sorted({tuple(raw[i:i+3]) for i in range(0,len(raw),4)})
            assert len(colors) <= 16
            index = {color:i for i,color in enumerate(colors)}
            palette = bytes(component for color in colors for component in color)
            indexed = []
            for src in images:
                plate = Image.frombytes("P", src.size, bytes(index[rgb[:3]] for rgb in (src.get_flattened_data() if hasattr(src,"get_flattened_data") else src.getdata())))
                plate.putpalette(palette)
                indexed.append(plate)
            compact = pack(indexed, {"bits":4})
            if len(compact) < len(encoded):
                encoded, setting = compact, "4-bit shared palette"
        decoded = bytearray()
        with Image.open(io.BytesIO(encoded)) as im:
            assert im.n_frames == frames and im.size == (width,height)
            for i in range(frames):
                im.seek(i)
                decoded.extend(im.convert("RGBA").tobytes())
                assert im.info.get("duration") == delay, (fmt, i, im.info.get("duration"))
        digest = hashlib.sha256(decoded).hexdigest()
        if digest != clip["rgbaSha256"] or decoded != raw:
            raise ValueError("Image or timing failed for " + clip["id"])
        ext = ".apng" if fmt == "PNG" else ".webp"
        if directory:
            (directory / (clip["id"] + ext)).write_bytes(encoded)
        evidence.append({"id":clip["id"],"inputMode":setting,"bytes":len(encoded),"rgbaSha256":digest,"fileSha256":hashlib.sha256(encoded).hexdigest()})
    return {"name":"APNG" if fmt == "PNG" else "Lossless animated WebP","totalBytes":sum(c["bytes"] for c in evidence),"clips":evidence}

if __name__ == "__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("reference",type=Path)
    parser.add_argument("report",type=Path)
    parser.add_argument("--files",type=Path)
    args=parser.parse_args()
    if args.files:
        args.files.mkdir(parents=True,exist_ok=True)
    source=json.loads(args.reference.read_text())
    result={"formats":[measure(source,f,args.files) for f in ("PNG","WEBP")],
            "scope":"Complete animation files; each encoding decoded to the identical RGBA frames with identical timing. Standard decoders run offchain in these comparisons; their code and EVM gas have not been measured.",
            "pillow":pillow_version,"libwebp":features.version("webp")}
    args.report.write_text(json.dumps(result,indent=2)+"\n")
    print([(r["name"],r["totalBytes"]) for r in result["formats"]])
