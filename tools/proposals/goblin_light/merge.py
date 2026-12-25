# python3 tools/proposals/goblin_light/merge.py : puts low.json into a/fig_*.json; refuses a body whose points have changed (then run lighter.py in.json out.json .36)
import json,hashlib,os
here=os.path.dirname(os.path.abspath(__file__)); A=os.path.join(here,'..','..','..','a')
for k,v in json.load(open(os.path.join(here,'low.json'))).items():
    f=os.path.join(A,f'fig_{k}.json'); d=json.load(open(f))
    if hashlib.md5(d['p'].encode()).hexdigest()!=v['points']: print(k,'body changed, skipped'); continue
    d['low']=v['low']; json.dump(d,open(f,'w'),separators=(',',':')); print(k,'ok')
