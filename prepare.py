"""Validate pinned SECOM bytes and build a direct-open JavaScript data file."""
from pathlib import Path
from datetime import datetime
import hashlib, zipfile, math, json, re, sys, shutil

base = Path(__file__).resolve().parent
raw = base / 'raw'
raw.mkdir(exist_ok=True)
archive = raw / 'secom.zip'
names = ['secom.data', 'secom_labels.data', 'secom.names']
manifest = raw / 'SHA256SUMS'
if not archive.exists() and not manifest.exists():
    shutil.copyfile(Path.home() / 'Downloads' / 'secom.zip', archive)
with zipfile.ZipFile(archive) as z:
    for name in names:
        blob = z.read(name)
        path = raw / name
        if not path.exists() and not manifest.exists():
            path.write_bytes(blob)
        if path.read_bytes() != blob:
            raise ValueError(name)
hashes = ''.join(hashlib.sha256(p.read_bytes()).hexdigest()+'  '+p.name+'\n'
                 for p in [archive]+[raw / n for n in names])
if not manifest.exists() and '--pin' in sys.argv:
    manifest.write_bytes(hashes.encode())
if hashes != manifest.read_text():
    raise ValueError('Source hashes changed')

matrix = (raw / names[0]).read_text().splitlines()
labels = (raw / names[1]).read_text().splitlines()
if len(matrix) != 1567 or len(labels) != len(matrix):
    raise ValueError('Row count mismatch')
rows, times = [], []
for i,(line,label) in enumerate(zip(matrix,labels),1):
    fields = line.split()
    match = re.fullmatch(r'(-1|1) "(.+)"',label)
    if len(fields)!=590 or not match:
        raise ValueError(i)
    stamp = match[2]
    fmt = '%d/%m/%Y %H:%M:%S'
    time = datetime.strptime(stamp,fmt)
    if time.strftime(fmt)!=stamp:
        raise ValueError(stamp)
    times.append(time)
    values = [None if x=='NaN' else float(x) for x in fields]
    if any(x is not None and not math.isfinite(x) for x in values):
        raise ValueError(i)
    rows.append([int(match[1]),stamp,values])
fails = sum(y==1 for y,_,_ in rows)
missing = sum(v.count(None) for _,_,v in rows)
if len(set(times))!=1534 or times!=sorted(times):
    raise ValueError('Unexpected timestamp sequence')
if fails!=104 or missing!=41951:
    raise ValueError('Unexpected totals')
print(len(rows),fails,missing,min(times),max(times),len(set(times)),sum(b<a for a,b in zip(times,times[1:])))
output = ('// McCann & Johnston (2008), UCI SECOM, CC BY 4.0. See raw/LICENSE.md\nconst records='+
          json.dumps(rows,separators=(',',':'),allow_nan=False)+';\n').encode()
dest = base / 'data.js'
if '--check' in sys.argv:
    if dest.read_bytes()!=output:
        raise ValueError('Generated records differ')
else:
    dest.write_bytes(output)
