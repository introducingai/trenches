"""Commit canonical SVG bytes and build stereo drawings for the Genesis template study."""
import base64
import hashlib
import json
import struct
import sys
from pathlib import Path

sys.dont_write_bytecode = True
from encode import chunk, encode

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
PUBLIC = ROOT / 'public'
DESIGNS = {
    'trench': ('trench', 3132),
    'console': ('resident', 744),
    'graft': ('resident', None),
    'avozinha': ('resident', None),
    'lobo': ('resident', None),
    'comb': ('trench', 43),
    'traverse': ('trench', 9),
    'court': ('trench', 6),
}
HISTORICAL = {'trench', 'console'}
PINNED_ENCODER = '6bdd030287200381378fd7f80e2c5ad634130f8b21ff527196d1a47ab8af3dc4'
PINNED_DEFINITION = 'e86b43603308114f7a83d4aa7f6a5bfb8371ea176ce11fb7f2e6383a2fd6282d'
FORMAT = struct.pack('<HHIIHH', 1, 2, 48000, 192000, 4, 16)

def sha(data):
    return hashlib.sha256(data).hexdigest()

def read_json(path):
    return json.loads(path.read_bytes())

def historical_wave(kind, design_id, svg_hash, table):
    proof_file = ROOT / 'evidence/pair-1.json'
    proof = read_json(proof_file)
    record = next(r for r in proof['records'] if r['kind'] == kind and r['design'] == design_id)
    partner = next(r for r in proof['records'] if r['kind'] != kind)
    tx = next(t for t in proof['transactions'] if t['id'] == 'mint' and t['outcome'] == 'confirmed')
    archive_file = HERE / (kind + '-archive.json')
    archive = read_json(archive_file)
    if (record['metadataHash'] != '0x' + archive['sourceMetadataSha256'] or
        archive['sourceDesignId'] != design_id or record['artworkVersion'] != archive['sourceCatalogueArtworkVersion']):
        raise ValueError('archived soundtrack and verified pair refer to different catalogue sources')
    definitions = (HERE/'definition.json').read_bytes()
    rules = (HERE/'rules.txt').read_bytes()
    if sha(definitions) != PINNED_DEFINITION or sha((HERE/'encode.py').read_bytes()) != PINNED_ENCODER:
        raise ValueError('archived encoder drift')
    birth = table + bytes(archive['columns']) + bytes([archive['focus']])
    state = dict(chain=proof['chainId'], collection=proof[kind], token=proof['tokenId'], depth=0,
        asset=svg_hash, head='00'*32, ground=sha(birth), definition=sha(definitions), birth=birth.hex(),
        definitionBytes=base64.b64encode(definitions).decode(), rulesBytes=base64.b64encode(rules).decode())
    wav = encode(state)
    provenance = dict(binding='historical-testnet', profile='strata/0x-carrier/cs04',
        chainId=proof['chainId'], collection=proof[kind], tokenId=str(proof['tokenId']),
        pairedDesignId=partner['design'], carrierDepth=0, referenceBlock=proof['block'],
        referenceBlockHash=proof['blockHash'], mintTransaction=tx['hash'],
        pairProofSha256=sha(proof_file.read_bytes()), sourceSurveySha256=sha(archive_file.read_bytes()),
        sourceMetadataSha256=archive['sourceMetadataSha256'], sourceSvgSha256=archive['sourceSvgSha256'],
        sourceWavSha256=archive['sourceWavSha256'], sourceCatalogueArtworkVersion=record['artworkVersion'],
        birthSha256=sha(birth), definitionSha256=sha(definitions), rulesSha256=sha(rules), encoderSha256=PINNED_ENCODER)
    return wav, provenance

def design_wave(art_digest, table):
    # A studio drawing carries no NFT identifier in metadata, samples, or hidden watermarks.
    envelope = b'STXY' + bytes.fromhex(art_digest) + hashlib.sha256(table).digest() + table
    body = b'WAVE' + chunk(b'fmt ', FORMAT) + chunk(b'stxy', envelope) + chunk(b'data', table*96)
    wav = b'RIFF' + struct.pack('<I', len(body)) + body
    return wav, dict(binding='unissued-design', profile='strata/xy-study/1',
        chainId=None, collection=None, tokenId=None, pairedDesignId=None, referenceBlock=None)

def build(key):
    kind, design_id = DESIGNS[key]
    folder = PUBLIC / key
    art = (folder/'plate.svg').read_bytes()
    table = (folder/'trace.bin').read_bytes()
    if len(table) != 2048:
        raise ValueError('invalid XY table length')
    samples = struct.unpack('<1024h', table)
    if max(map(abs, samples)) > 24576 or len(set(samples)) < 20:
        raise ValueError('invalid XY trace range or variation')
    build_wave = historical_wave(kind,design_id,sha(art),table) if key in HISTORICAL else design_wave(sha(art),table)
    wav, provenance = build_wave
    inputs = read_json(folder/'inputs.json')
    manifest = dict(schema='strata/study/founder-template/2', studyKey=key, kind=kind, designId=design_id,
        releaseStatus='unsigned proposal', releaseNumber=None, **provenance,
        points=512, sourceWidth=1024, sourceHeight=1024, amplitude=24576, sampleRate=48000, sampleFrames=49152,
        artFile='plate.svg', artMimeType='image/svg+xml', artSha256=sha(art), artBytes=len(art),
        traceTableSha256=sha(table), wavSha256=sha(wav), wavBytes=len(wav), 
        editionInputBytes=inputs['bytes'], recipeBytes=inputs['bytes'], traceBytes=len(table),
        generatorSha256=inputs['generatorSha256'], inputSha256=sha((folder/'inputs.json').read_bytes()),
        sourceCredit='The Trenches by Mr G')
    if key in {'graft','avozinha'}:
        manifest['fieldRosterKey'] = {'graft':'graft','avozinha':'avo'}[key]
        manifest['fieldRosterCommit'] = '629be296531ef3b6d9b1290384fed4bf9dbec7ac'
    (folder/'carrier.wav').write_bytes(wav)
    (folder/'manifest.json').write_bytes((json.dumps(manifest,indent=2) + '\n').encode('utf-8'))

if __name__ == '__main__':
    for key in sys.argv[1:] or DESIGNS:
        build(key)
