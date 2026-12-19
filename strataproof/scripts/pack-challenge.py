"""Assemble the public first challenge from version-controlled sources."""
from pathlib import Path
from sys import argv
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

root, target = Path(argv[1]), Path(argv[2])
with ZipFile(target, 'w', compression=ZIP_DEFLATED) as archive:
    for directory in ['proof', 'engine/fixtures']:
        for entry in sorted((root / directory).iterdir()):
            if not entry.is_file() or directory == 'engine/fixtures' and entry.suffix != '.json':
                continue
            item = ZipInfo('Strata-PQ-Press-Rights/' + entry.name, (2026, 12, 7, 0, 0, 0))
            item.external_attr = 0o100644 << 16
            item.compress_type = ZIP_DEFLATED
            archive.writestr(item, entry.read_bytes())
