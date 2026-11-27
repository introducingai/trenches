"""Run a private, time-limited residency on a dedicated Linux host."""
import argparse
from collections import Counter
import hashlib
import json
import os
from pathlib import Path
import shutil
import socket
import statistics
import subprocess
import time
import urllib.request

ROOT = Path(__file__).resolve().parents[1]
HTTP = urllib.request.build_opener(urllib.request.ProxyHandler({}))


def field(path, payload=None):
    data = None if payload is None else json.dumps(payload).encode()
    req = urllib.request.Request('http://127.0.0.1:3000'+path, data=data,
                                 headers={'Content-Type':'application/json'})
    with HTTP.open(req, timeout=5) as response:
        return json.load(response)


def process_usage(root_pid):
    processes = {}
    for path in Path('/proc').glob('[0-9]*/stat'):
        try:
            cols = path.read_text().rsplit(')', 1)[1].split()
        except (FileNotFoundError, PermissionError, ProcessLookupError):
            continue
        processes[int(path.parent.name)] = (int(cols[1]), sum(map(int,cols[11:15])), int(cols[21]))
    family = {root_pid}
    while True:
        descendants = {pid for pid,(parent,_,_) in processes.items() if parent in family}
        if descendants <= family:
            break
        family |= descendants
    rows = [processes[pid] for pid in family if pid in processes]
    return (sum(r[1] for r in rows) / os.sysconf('SC_CLK_TCK'),
            sum(r[2] for r in rows) * os.sysconf('SC_PAGE_SIZE'))


def size(data):
    total = 0
    for base, _, files in os.walk(data):
        for filename in files:
            try:
                total += (Path(base)/filename).stat().st_blocks * 512
            except FileNotFoundError:
                continue
    return total


def results(data):
    folders = sorted((data/'commissions').glob('*/commission.json'))
    starts, images, layouts, durations = [], [], Counter(), []
    for path in folders:
        folder = path.parent
        starts.append(path.stat().st_mtime)
        if not (folder/'hung.json').exists():
            continue
        durations.append((folder/'hung.json').stat().st_mtime - starts[-1])
        for seat in json.loads(path.read_text())['seats']:
            key = seat['character']
            scene = json.loads((folder/(key+'.json')).read_text())
            # Ignore edition numbers, captions and random object IDs to measure layout reuse.
            for node in scene['nodes']:
                for k in ('text','id','fontSize'):
                    node.pop(k,None)
            for stroke in scene['strokes']:
                stroke.pop('id',None)
            layouts[hashlib.sha256(json.dumps(scene,sort_keys=True).encode()).hexdigest()] += 1
            images.append(hashlib.sha256((folder/(key+'.png')).read_bytes()).hexdigest())
    starts.sort()
    gaps = [b-a for a,b in zip(starts, starts[1:])]
    return dict(commissions=len(starts), settled=len(durations), incomplete=len(starts)-len(durations),
                median_seconds_between_commissions=statistics.median(gaps) if gaps else None,
                median_seconds_to_wall=statistics.median(durations) if durations else None,
                submitted_images=len(images), distinct_pngs=len(set(images)), distinct_layouts=len(layouts))


def run(folder, seconds, interval):
    for port in (3000,8787):
        with socket.socket() as sock:
            if sock.connect_ex(('127.0.0.1',port)) == 0:
                raise RuntimeError(f'Port {port} is already in use')
    folder.mkdir(parents=True, exist_ok=False)
    data = folder/'data'
    start=time.time()
    deadline=start+seconds
    env=dict(os.environ,TRENCHES_PILOT_DATA=str(data), TRENCHES_INTERVAL=str(interval),
             TRENCHES_STOP_AT=str(deadline))
    peak=0
    cpu=0
    samples=0
    status='interrupted'
    with (folder/'service.log').open('w') as log, (folder/'samples.jsonl').open('w') as series:
        service=subprocess.Popen(['bash',ROOT/'pilot/start.sh'],env=env,stdout=log,stderr=subprocess.STDOUT)
        try:
            for _ in range(60):
                if service.poll() is not None:
                    raise RuntimeError('Service exited during startup')
                try:
                    if field('/api/state')['paused']:
                        break
                except OSError:
                    pass
                time.sleep(1)
            else:
                raise RuntimeError('New field did not enter its idle state')
            for slot in ('graft','lobo','avo','console'):
                field('/api/active',dict(id=slot,active=True))
            while service.poll() is None:
                used, rss=process_usage(service.pid)
                peak=max(peak,rss)
                cpu=max(cpu,used)
                series.write(json.dumps(dict(time=time.time(),rss_bytes=rss,cpu_seconds=used,
                                             data_bytes=size(data),free_bytes=shutil.disk_usage(data).free))+'\n')
                series.flush()
                samples+=1
                if time.time()>deadline+300:
                    raise RuntimeError('Commission drain exceeded five minutes')
                time.sleep(5 if seconds<300 else 30)
            if service.returncode:
                raise RuntimeError(f'Pilot exited with status {service.returncode}')
            status='finished'
        finally:
            if service.poll() is None:
                service.terminate()
                service.wait(timeout=30)
            report=dict(status=status,requested_seconds=seconds, interval_seconds=interval,
                        elapsed_seconds=round(time.time()-start,1),sample_count=samples,
                        peak_sampled_tree_rss_bytes=peak,sampled_tree_cpu_seconds=round(cpu,2),
                        data_growth_from_empty_bytes=size(data),**results(data))
            (folder/'report.json').write_text(json.dumps(report,indent=2)+'\n')
            print(json.dumps(report,indent=2),flush=True)
    if not report['settled'] or report['incomplete']:
        raise RuntimeError('Trial produced missing or unsettled commissions')


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('directory',type=Path,help='new trial directory')
    p.add_argument('--seconds',type=int,default=86400)
    p.add_argument('--interval',type=int,default=900)
    args=p.parse_args()
    if min(args.seconds,args.interval)<1:
        p.error('duration and interval must be positive')
    run(args.directory.resolve(),args.seconds,args.interval)
