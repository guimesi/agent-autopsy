"""Package the editable source, tests and a portable single-file build."""
from pathlib import Path
import base64
import re
from zipfile import ZipFile, ZIP_DEFLATED
root=Path(__file__).resolve().parent
dist=root/'dist'

def read(path):
    return (dist/path).read_text(encoding='utf-8-sig')

def uri(path,kind):
    return 'data:'+kind+';base64,'+base64.b64encode((dist/path).read_bytes()).decode('ascii')

def portable():
    html=read('index.html')
    css=read('style.css')
    for font in ('dm400.ttf','dm600.ttf','dm700.ttf'):
        css=css.replace('url('+font+')','url('+uri(font,'font/ttf')+')')
    html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+css+'</style>')
    html=html.replace('mark.svg',uri('mark.svg','image/svg+xml'))
    sources=re.findall(r'<script src="([^"]+)" defer></script>',html)
    html=re.sub(r'<script src="([^"]+)" defer></script>','',html)
    scripts=[]
    for f in sources:
        code=read(f)
        if f=='study.js':
            code=re.sub(r'<a class="secondary" href="Agent-Autopsy.zip".*?</a>','',code)
            for license in ('sql-LICENSE.txt','dmsans-OFL.txt'):
                code=code.replace('href="'+license+'"','download="'+license+'" href="'+uri(license,'text/plain')+'"')
        assert '</script' not in code.lower()
        scripts.append('<script>\n'+code+'\n</script>')
    # Leave the header element in the DOM for bilingual initialization.
    html=html.replace('class="secondary" id="code" href="Agent-Autopsy.zip" download','id="code" hidden style="display:none"')
    html=html.replace('</body>','\n'.join(scripts)+'</body>')
    assert not re.search(r'(?:src|href)="(?!#|data:)',html)
    assert 'Agent-Autopsy.zip' not in html
    assert len(scripts)==6
    return html

if __name__=='__main__':
    with ZipFile(dist/'Agent-Autopsy.zip','w',ZIP_DEFLATED,compresslevel=9) as z:
        z.writestr('Agent-Autopsy.html',portable().encode('utf-8'))
        for name in ('test.cjs','README.md','validate.py','package.py'):
            z.write(root/name,name)
        for f in sorted(dist.iterdir()):
            if f.suffix in {'.js','.svg','.ttf','.css','.html','.txt'}:
                z.write(f,'dist/'+f.name)
    print('Built', (dist/'Agent-Autopsy.zip').stat().st_size, 'bytes')
