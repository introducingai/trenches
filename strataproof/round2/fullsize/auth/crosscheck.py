"""Verify the whole-JPEG witness independently using dilithium-py 1.5.1."""
import base64
import hashlib
import json
from pathlib import Path
from dilithium_py.ml_dsa import ML_DSA_65

HERE = Path(__file__).resolve().parent
h = lambda data: hashlib.sha256(data).digest()
word = lambda n: int(n).to_bytes(32, 'big')
addr = lambda a: word(int(a[2:], 16))

def main():
    data = json.loads((HERE / 'endorsement.json').read_bytes())
    archive = json.loads((HERE.parent / 'evidence.json').read_bytes())
    manifest = json.loads((HERE.parent / 'manifest.json').read_bytes())
    original = (HERE.parent / 'brallier-formation.jpg').read_bytes()
    der = base64.b64decode(data['publicKeySpkiBase64'], validate=True)
    if der[:22].hex() != '308207b2300b0609608648016503040312038207a100' or len(der) != 1974:
        raise ValueError('Unexpected key')
    key = der[22:]
    key_id = h(key)
    page_hash = h(b''.join(addr(p['address']) for p in archive['pages']))
    file_hash = h(original)
    expected = {'purpose':'strata.archive-file-witness.v1','chainId':str(archive['chain']['id']),
                'collection':archive['nft']['address'],'tokenId':str(archive['nft']['tokenId']),
                'mimeType':'image/jpeg','width':manifest['width'],'height':manifest['height'],
                'fileBytes':len(original),'fileSha256':file_hash.hex(),'pageCount':len(archive['pages']),
                'pageAddressesSha256':page_hash.hex(),'keyId':key_id.hex()}
    if data['claim'] != expected or key_id.hex() != (HERE/'witness.sha256').read_text().strip():
        raise ValueError('Untrusted claim or key')
    c = expected
    digest = h(b''.join([h(c['purpose'].encode()),word(c['chainId']),addr(c['collection']),word(c['tokenId']),
              h(c['mimeType'].encode()),word(c['width']),word(c['height']),word(c['fileBytes']),file_hash,
              word(c['pageCount']),page_hash,key_id]))
    signature = base64.b64decode(data['signatureBase64'],validate=True)
    if digest.hex() != data['messageSha256'] or not ML_DSA_65.verify(key,digest,signature):
        raise ValueError('Invalid full-file endorsement')
    if ML_DSA_65.verify(key,digest,signature,ctx=b'mint'):
        raise ValueError('Incorrect purpose accepted')
    print('Independent Python verified the ML-DSA-65 endorsement and the complete 739,913-byte JPEG digest.')

if __name__ == '__main__':
    main()
