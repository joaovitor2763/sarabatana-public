# weights.py : fetch the single-view Pixal3D weights at the revision we used (run inside image-to-3dlab). dinov3.gguf stays out: bootstrap_pixal3d.py fetches it after you accept its licence
from huggingface_hub import snapshot_download
import os,hashlib,json
p='vendor/pixal3d-cpp/models/pixal3d-sv'; os.makedirs(p,exist_ok=True)
snapshot_download('raven38/pixal3d-sv-q8_0-v1',revision='46d399ac986f45a0d7f5b1ca5058614d8729a131',local_dir=p,max_workers=4,ignore_patterns=['dinov3.gguf'],token=False)
man=open(p+'/pixal3d-models.json').read()
for f in sorted(os.listdir(p)):
    if f.endswith('.gguf'):
        h=hashlib.file_digest(open(p+'/'+f,'rb'),'sha256').hexdigest(); print(f,os.path.getsize(p+'/'+f),'sha256 ok' if h in man else 'NOT IN MANIFEST '+h)
