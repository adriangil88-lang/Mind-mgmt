import base64,json,io,os,glob
from PIL import Image
def b64(path,mime):
    return f"data:{mime};base64,"+base64.b64encode(open(path,'rb').read()).decode()
A='assets/'
# tablero a calidad/peso razonable
im=Image.open(A+'board.jpg'); buf=io.BytesIO(); im.save(buf,'JPEG',quality=78,optimize=True)
board="data:image/jpeg;base64,"+base64.b64encode(buf.getvalue()).decode()
assets={'board':board,
 'icon':[b64(A+f'icon_{i:02d}.png','image/png') for i in range(16)],
 'featcard':[b64(A+f'featcard_{i:02d}.jpg','image/jpeg') for i in range(16)],
 'face':{n:b64(A+f'face_{n}.jpg','image/jpeg') for n in ['bill','dusty','meru','lyme','imm1','imm2','imm3','imm4','duncan','perrier']},
 'rcard':{k:b64(A+f'rcard_{k}.jpg','image/jpeg') for k in ['karl','pipe','karlP','pipeP','magician','magicianP','eraser','eraserP']},
 'acard':{k:b64(A+f'acard_{k}.jpg','image/jpeg') for k in ['meru','lyme','bill','dusty','duncan','perrier']},
 'escort':{k:b64(A+f'escort_{k}.jpg','image/jpeg') for k in ['animal','decoy1','decoy2','decoy3','back']},
 'dolphin':b64(A+'ally_dolphin.jpg','image/jpeg')}
rules=open('web/rules.html.txt').read()
parts=[]
parts.append('<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><title>MIND MGMT digital</title><style>'+open('web/style.css').read()+'</style></head><body>')
parts.append('<script>window.ASSETS='+json.dumps(assets)+';window.RULES_HTML='+json.dumps(rules)+';window.RULEBOOK_HTML='+json.dumps(open('web/rulebook.html.txt').read())+';</script>')
for f in ['engine.js','ai1.js','ai2.js','ai3.js']:
    parts.append('<script>'+open('src/'+f).read()+'</script>')
parts.append('<script>'+open('web/ui.js').read().replace('/*TRAINED*/null',(open('tools/profile_trained.json').read() if __import__('os').path.exists('tools/profile_trained.json') else 'null'))+'</script><script>window.addEventListener("load",function(){MMUI.boot();});</script></body></html>')
out='mindmgmt.html'
open(out,'w').write(''.join(parts))
print(out,os.path.getsize(out)//1024,'KB')
