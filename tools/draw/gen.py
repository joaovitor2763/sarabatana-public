import base64,json,os,sys,urllib.request
def gen(out,prompt,refs=(),aspect='16:9',model='openai/gpt-image-2.6-sunburst',**kw):
    b=dict(model=model,prompt=prompt,aspect_ratio=aspect,**kw)
    if refs: b['input_references']=[{"type":"image_url","image_url":{"url":"data:image/%s;base64,"%('png' if r.endswith('png') else 'jpeg')+base64.b64encode(open(r,'rb').read()).decode()}} for r in refs]
    q=urllib.request.Request("https://api.impossibl.com/v1/images",data=json.dumps(b).encode(),headers={"Authorization":"Bearer "+os.environ["IMPOSSIBL_API_KEY"],"Content-Type":"application/json"})
    try: r=json.load(urllib.request.urlopen(q,timeout=280))
    except urllib.error.HTTPError as e: print(out,e.code,e.read()[:500]); return
    open(out,'wb').write(base64.b64decode(r['data'][0]['b64_json'])); print(out,r.get('usage',{}).get('cost'),r['data'][0].get('media_type'))
