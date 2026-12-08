"""Archive compact per-ID totals and digest the locally generated journals."""
import argparse
import csv
import gzip
import hashlib
import json
import shutil
from pathlib import Path

def file_hash(path):
    h=hashlib.sha256()
    with path.open('rb') as source:
        while chunk:=source.read(1024*1024):h.update(chunk)
    return h.hexdigest()

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('render_directory',type=Path)
    parser.add_argument('output_directory',type=Path)
    parser.add_argument('--gen0-run',type=Path)
    args=parser.parse_args()
    args.output_directory.mkdir(parents=True,exist_ok=True)
    evidence={'algorithm':'SHA-256','inventories':{},'runs':{}}
    for inventory in ['inventory.json','inventory-anatomy.json']:
        evidence['inventories'][inventory]=file_hash(args.render_directory/inventory)
    for v in ['gen0','engineering']:
        src=(args.gen0_run if v=='gen0' else None) or args.render_directory/v
        summary=json.loads((src/'summary.json').read_text())
        assert summary['variant']==v and summary['slots']==4000 and summary['designs']==8000
        setup=summary['setup']
        assert setup['catalogueTransactions']+1==setup['totalPreparationTransactions']
        assert sum(c['gas'] for c in summary['categories'].values())==setup['totalPreparationGas']
        assert setup['catalogueGas']+setup['pressCreationGas']==setup['totalPreparationGas']
        with (src/'pair-costs.csv').open() as stream:
            rows=list(csv.DictReader(stream))
        assert list(map(lambda r:int(r['id']),rows))==list(range(1,4001))
        assert sum(int(row['total_design_gas']) for row in rows)+sum(summary['categories'][k]['gas'] for k in ['createCatalogue','seal'])==setup['catalogueGas']
        h=hashlib.sha256()
        with gzip.open(src/'transactions.jsonl.gz','rb') as stream:
            for line in stream:h.update(line)
        evidence['runs'][v]={'localReceiptMetricsCsvSha256':file_hash(src/'transactions.csv'),'uncompressedCalldataJournalSha256':h.hexdigest(),
            'pairCostsCsvSha256':file_hash(src/'pair-costs.csv'),'summaryJsonSha256':file_hash(src/'summary.json')}
        for filename in ['summary.json','pair-costs.csv']:
            shutil.copyfile(src/filename,args.output_directory/(v+'-'+filename))
    (args.output_directory/'evidence-hashes.json').write_text(json.dumps(evidence,indent=2)+'\n')

if __name__=='__main__':main()
