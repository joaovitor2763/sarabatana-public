from PIL import Image
b=Image.new('RGB',(1536,1024),(90,120,140))
for i,n in enumerate(['idle','aim','load','dart']):
    q=Image.open(f'a/fp_{n}_natal.webp').convert('RGBA').resize((768,512));b.paste(q,(i%2*768,i//2*512),q)
b.save('h.jpg')
