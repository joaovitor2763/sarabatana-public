# sheet2.py prefix out.jpg title drawing_front [drawing_back]
import sys; from PIL import Image,ImageDraw
p,o,t=sys.argv[1:4]; dr=sys.argv[4:]; S=800; L=[('desenho: frente' if i==0 else 'desenho: costas',x) for i,x in enumerate(dr)]+[(n,f'{p}_{k}.png') for n,k in (('frente','front'),('tres quartos','threeq'),('lado','side'),('costas','back'))]
W=Image.new('RGB',(S*len(L),S+56),(172,172,172)); d=ImageDraw.Draw(W)
for i,(n,f) in enumerate(L):
    im=Image.open(f).convert('RGBA').resize((S,S)); W.paste(im,(S*i,56),im); d.text((S*i+20,14),(t+' | ' if i==0 else '')+n,fill=(30,30,30),font_size=28)
W.save(o,quality=88)
