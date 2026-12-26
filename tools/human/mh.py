# MakeHuman 기본 메쉬(CC0) 읽기: 몸 형태 섞기, 관절 위치
import numpy as np, json, os
D=os.environ['MHDATA']
def load():
    V=[];T=[];F=[];FT=[];G=[];g=''
    for l in open(D+'/3dobjs/base.obj'):
        p=l.split()
        if not p: continue
        if p[0]=='v': V.append([float(x) for x in p[1:4]])
        elif p[0]=='vt': T.append([float(x) for x in p[1:3]])
        elif p[0]=='g': g=p[1]
        elif p[0]=='f':
            a=[q.split('/') for q in p[1:]]
            F.append([int(q[0])-1 for q in a]);FT.append([int(q[1])-1 for q in a]);G.append(g)
    return np.array(V),np.array(T),F,FT,G
def target(V,name,w):
    if abs(w)<1e-6: return
    for l in open(f'{D}/targets/{name}.target'):
        if l[0]=='#': continue
        p=l.split()
        if len(p)==4: V[int(p[0])]+=w*np.array([float(x) for x in p[1:]])
def shape(V0,race,mus,wgt,hgt=0,prop=0,extra=()):
    V=V0.copy()
    for r,w in race.items(): target(V,f'macrodetails/{r}-male-young',w)
    ms={'maxmuscle':max(0,mus),'averagemuscle':1-abs(mus),'minmuscle':max(0,-mus)}
    ws={'maxweight':max(0,wgt),'averageweight':1-abs(wgt),'minweight':max(0,-wgt)}
    for m,a in ms.items():
        for w,b in ws.items():
            if a*b<1e-6: continue
            target(V,f'macrodetails/universal-male-young-{m}-{w}',a*b)
            if hgt: target(V,f'macrodetails/height/male-young-{m}-{w}-{"maxheight" if hgt>0 else "minheight"}',a*b*abs(hgt))
            if prop: target(V,f'macrodetails/proportions/male-young-{m}-{w}-{"idealproportions" if prop>0 else "uncommonproportions"}',a*b*abs(prop))
    for n,w in extra: target(V,n,w)
    return V
SK=json.load(open(D+'/rigs/default.mhskel'))
WT=json.load(open(D+'/rigs/default_weights.mhw'))['weights']
def joints(V): return {k:V[v].mean(0) for k,v in SK['joints'].items()}
