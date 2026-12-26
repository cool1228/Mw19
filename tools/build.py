"""Validate script syntax, GLB headers and asset references, then package static files."""
import gzip, json, re, struct, subprocess, zipfile
from pathlib import Path

html=Path('index.html').read_text()
for src in re.findall('data-src="([^"]+)"',html):
    assert Path(src).is_file(),src
for path in Path('js').glob('*.js'):
    subprocess.run(['node','--check',path],check=True)
for script in re.findall(r'<script[^>]*>(.*?)</script>',html,re.S):
    if script.strip():
        subprocess.run(['node','--check'],input=script,text=True,check=True)
paths=[Path('index.html')]+[p for folder in ('js','vendor','models') for p in Path(folder).rglob('*') if p.is_file()]
for p in paths:
    if '.glb' in p.suffixes:
        b=gzip.decompress(p.read_bytes()) if p.suffix=='.gz' else p.read_bytes()
        magic,version,size,length=struct.unpack_from('<4sIII',b)
        assert magic==b'glTF' and version==2 and size==len(b),p
        data=json.loads(b[20:20+length])
        print(p,len(data['meshes']),len(data.get('images',[])),len(data.get('animations',[])))
with zipfile.ZipFile('dist.zip','w',zipfile.ZIP_DEFLATED,compresslevel=3) as out:
    for p in paths:
        out.write(p)
    out.write('AUDIO_CREDITS.md')
print('Built dist.zip')
