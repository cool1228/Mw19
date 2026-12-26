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
# Verify the offline LOD file covers valid vertex ranges in this exact island.
raw=gzip.decompress(Path('js/rebirth.glb.gz').read_bytes())
island=json.loads(raw[20:20+int.from_bytes(raw[12:16],'little')])
limit={idx:island['accessors'][p['attributes']['POSITION']]['count']
       for idx,mesh in enumerate(island['meshes']) for p in mesh['primitives']}
lod=gzip.decompress(Path('js/rebirth-lod.gz').read_bytes())
i=0
cells=set()
while i<len(lod):
    mat,key,full,n=struct.unpack_from('<4i',lod,i)
    assert (mat,key) not in cells and full>n>0 and n%3==0 and i+16+n*4<=len(lod)
    assert max(struct.unpack_from(f'<{n}I',lod,i+16))<limit[mat]
    cells.add((mat,key))
    i+=16+n*4
assert cells and i==len(lod)
print('Verified distant geometry for',len(cells),'cells')
with zipfile.ZipFile('dist.zip','w',zipfile.ZIP_DEFLATED,compresslevel=3) as out:
    for p in paths:
        out.write(p)
    out.write('AUDIO_CREDITS.md')
print('Built dist.zip')
