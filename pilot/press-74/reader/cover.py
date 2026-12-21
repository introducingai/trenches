"""Bind one local JPEG to the final WAV and exact score bytes of a Press 73 take."""

import argparse
import hashlib
import json
from pathlib import Path
import re
import sys

import replay

SCHEMA = "trenches/cover/1"
HASHES = ("coverSha256", "scoreSha256", "head", "wavSha256")


def encode(record):
    return json.dumps(record, sort_keys=True, separators=(",", ":")).encode("ascii")


def seal(fields):
    return dict(fields, id=replay.sha(encode(fields)))


def bounded(path, limit):
    with path.open("rb") as stream:
        data = stream.read(limit + 1)
    replay.require(len(data) <= limit, f"Unexpected size for {path.name}")
    return data


def read(path):
    item = json.loads(bounded(path, 4096).decode(), object_pairs_hook=replay.unique)
    replay.require(isinstance(item, dict) and
                   set(item) == {"schema", "rights", "previous", "id", *HASHES}
                   and item["schema"] == SCHEMA and item["rights"] == "unreviewed",
                   "Unexpected cover record")
    keys = HASHES if item["previous"] is None else HASHES + ("previous",)
    for key in keys:
        replay.require(type(item[key]) is str and re.fullmatch("0x[0-9a-f]{64}", item[key]),
                       "Bad field " + key)
    identifier = item.pop("id")
    expected = seal(item)
    replay.require(identifier == expected["id"], "Cover record ID differs")
    return expected


def jpeg(path):
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        replay.require(stream.read(3) == b"\xff\xd8\xff", "Expected JPEG header")
        stream.seek(0)
        for block in iter(lambda: stream.read(65536), b""):
            digest.update(block)
        stream.seek(-2, 2)
        replay.require(stream.read() == b"\xff\xd9", "Missing JPEG end marker")
    return "0x" + digest.hexdigest()


def bind(cover, score, audio, prior=None):
    picture = jpeg(cover)
    data = bounded(score, replay.MAX_BYTES)
    supplied = bounded(audio, 44 + 6 * replay.FRAMES)
    turns = replay.replay(data, compare=supplied)[0]["turns"]
    previous = None
    if prior:
        parent = read(prior)
        replay.require(len(turns) > 1 and parent["head"] == turns[-2]["head"] and
                       parent["wavSha256"] == turns[-2]["wavSha256"] and
                       (len(turns) > 2 or parent["previous"] is None),
                       "Previous record does not describe the preceding take")
        previous = parent["id"]
    return seal(dict(schema=SCHEMA, rights="unreviewed", previous=previous,
                     coverSha256=picture, scoreSha256=replay.sha(data),
                     head=turns[-1]["head"], wavSha256=replay.sha(supplied)))


def run(action, cover, score, audio, record, prior=None):
    expected = bind(cover, score, audio, prior)
    if action == "make":
        with record.open("xb") as out:
            out.write(encode(expected) + b"\n")
    else:
        replay.require(read(record) == expected,
                       "Record differs from supplied files or prior link")
    return expected["id"]


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("action", choices=("make", "check"))
    for arg in ("cover", "score", "audio", "record", "--prior"):
        cli.add_argument(arg, type=Path)
    try:
        print(run(**vars(cli.parse_args())))
    except (ValueError, OSError, RecursionError) as exc:
        sys.exit(f"Cover check failed. {exc}")
