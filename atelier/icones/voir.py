from dessins import *
from playwright.sync_api import sync_playwright
def bloc(pal,bg,fg):
    return f'<div style="background:{bg};color:{fg};padding:20px;display:grid;grid-template-columns:repeat(8,1fr);gap:16px 8px;font:12px sans-serif;text-align:center">'+''.join(f'<div style="display:grid;justify-items:center;gap:6px">{ico(k,84,pal)}<span style="display:flex;gap:10px;align-items:center">{ico(k,24,pal)}{ico(k,18,pal)}</span>{v[0]}</div>' for k,v in I.items())+'</div>'
h='<body style="margin:0">'+bloc(NUIT,'#15283A','#fff')+bloc(JOUR,'#fff','#17364F')
open('v1.html','w').write(h)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=__import__('os').environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox']);pg=b.new_page(viewport={'width':1100,'height':800});pg.goto('file:///home/claude/charte2/v1.html');pg.screenshot(path='v1.png',full_page=True)
    # rien ne dépasse du cadre 4..44
    import io;from PIL import Image
    for k in I:
        pg.set_content(f'<body style="margin:0;background:#000">{ico(k,480,dict(L="#fff",S="#fff",O="#fff",N="#fff",M="#fff",G="#fff"))}');im=Image.open(io.BytesIO(pg.screenshot(clip=dict(x=0,y=0,width=480,height=480)))).convert('L').point(lambda v:255 if v>90 else 0);bb=im.getbbox()
        if min(bb[:2])<38 or max(bb[2:])>442:print(k,[v/10 for v in bb])
    b.close()
