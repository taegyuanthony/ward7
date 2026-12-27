# src/ 의 파일들을 ward7.html 한 개로 합친다:  python build.py
import re,pathlib,base64
r=pathlib.Path(__file__).parent;s=r/'src'
(s/'sfx.js').write_text('window.SFX={'+','.join(f'"{f.stem}":"{base64.b64encode(f.read_bytes()).decode()}"' for f in sorted((s/'sfx').glob('*.mp3')))+'};','utf-8')  # 효과음을 글자로 바꿔 넣는다
h=(s/'index.html').read_text('utf-8')
h=re.sub(r'<script src="([\w.]+)"></script>',lambda m:'<script>\n'+(s/m[1]).read_text('utf-8').replace('</script','<\\/script')+'\n</script>',h)
(r/'ward7.html').write_text(h,'utf-8');(r/'index.html').write_text(h,'utf-8')  # index.html = GitHub Pages 첫 화면
print(len(h))
