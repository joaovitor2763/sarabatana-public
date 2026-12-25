import sys; sys.path.insert(0,'/work/imp')
from gen import gen
from PIL import Image
from concurrent.futures import ThreadPoolExecutor as TP
def pad(n,w):
    a=Image.open(f'v_{n}.png').convert('RGBA').resize((w,w),Image.LANCZOS); c=Image.new('RGBA',(1536,1024),(0,0,0,0)); c.paste(a,((1536-w)//2,1024-w)); c.save(f'pad_{n}.png')
for n in ['idle','aim','reload']: pad(n,860)
T="Continue this exact picture outward to fill the wider canvas. Keep the hands, the blowgun, the wrap, the pompom, their position, size, pose, light and materials exactly as they are. Only complete the two thick cream fleece sleeves: they are cut off straight at the left and the right; draw the missing rounded outer sides of both forearm sleeves, so that each sleeve is a complete soft round fluffy arm that leaves the picture ONLY through the bottom edge, with empty transparent space to the left and to the right of it. Fluffy soft fur edge. Fully transparent background, no scenery, no shadow, no text."
def go(n):
    for kw in ({'resolution':'2K'},{}):
        gen(f'w_{n}.png',T,[f'pad_{n}.png'],'3:2',background='transparent',**kw)
        import os
        if os.path.exists(f'w_{n}.png'): break
with TP(3) as t: list(t.map(go,['idle','aim','reload']))
