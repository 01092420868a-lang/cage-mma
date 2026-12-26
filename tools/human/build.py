import numpy as np, json, sys
from mh import *
def nrm(v): return v/(np.linalg.norm(v,axis=-1,keepdims=True)+1e-12)
def rotv(ax,a): # 축-각 → 3x3
    x,y,z=nrm(np.array(ax,float)); c,s=np.cos(a),np.sin(a); C=1-c
    return np.array([[c+x*x*C,x*y*C-z*s,x*z*C+y*s],[y*x*C+z*s,c+y*y*C,y*z*C-x*s],[z*x*C-y*s,z*y*C+x*s,c+z*z*C]])
V0,T,F,FT,G=load()
def lr(n,w): return [('armslegs/l-'+n,w),('armslegs/r-'+n,w)]
def fit(sh,up,fo,th,sk,pec,dor,vs,tone): return lr('upperarm-shoulder-muscle-incr',sh)+lr('upperarm-muscle-incr',up)+lr('lowerarm-muscle-incr',fo)+lr('upperleg-muscle-incr',th)+lr('lowerleg-muscle-incr',sk)+[('torso/torso-muscle-pectoral-incr',pec),('torso/torso-muscle-dorsi-incr',dor),('torso/torso-vshape-incr',vs),('stomach/stomach-tone-incr',tone)]
SH=[shape(V0,{'african':.45,'caucasian':.25,'asian':.3},1,-.25,.2,.7,fit(.9,.95,.6,.45,.5,.6,.7,.35,1)),
    shape(V0,{'caucasian':1},.85,-.2,.3,.6,fit(.75,.8,.5,.4,.45,.45,.6,.35,1))]
BN=['pelv','abd','chest','neck','head']+[n+s for s in'01' for n in['sh','uaT','ua','el','fa','faT','hand','hip','thT','th','kn','shin','foot','toe']]
BI={n:i for i,n in enumerate(BN)}
bones=SK['bones']
def mapb(n): # MakeHuman 뼈 → [(게임 뼈, 비율)]
    s='0' if n.endswith('.L') else '1'; b=n.split('.')[0]
    if b=='root' or b=='pelvis': return 'pelv'
    if b=='spine05': return 'pelv'
    if b=='spine04' or b=='spine03': return 'abd'
    if b in('spine02','spine01','breast','clavicle','shoulder01'): return 'chest'
    if b.startswith('neck'): return 'neck'
    if b=='upperarm01': return 'uaT'+s
    if b=='upperarm02': return 'ua'+s
    if b=='lowerarm01': return 'fa'+s
    if b=='lowerarm02': return 'faT'+s
    if b=='wrist' or b.startswith('metacarpal') or b.startswith('finger'): return 'hand'+s
    if b=='upperleg01': return 'thT'+s
    if b=='upperleg02': return 'th'+s
    if b.startswith('lowerleg'): return 'shin'+s
    if b=='foot': return 'foot'+s
    if b.startswith('toe'): return 'toe'+s
    return 'head'
NV=len(V0); W=np.zeros((NV,len(BN)))
for n,l in WT.items():
    g=BI[mapb(n)]
    for v,w in l: W[v,g]+=w
bodyv=np.array(sorted({i for f,g in zip(F,G) if g=='body' for i in f})); 
s=W.sum(1); W[s>0]/=s[s>0][:,None]
# 가중치 부드럽게(몸 전체 이웃 평균 몇 번): 관절에서 골고루 휜다
nb=[set() for _ in range(NV)]
for f,g in zip(F,G):
    if g=='body':
        for a,b in zip(f,f[1:]+f[:1]): nb[a].add(b);nb[b].add(a)
import scipy.sparse as sp
r=[];c=[]
for i in bodyv:
    for j in nb[i]: r.append(i);c.append(j)
A=sp.csr_matrix((np.ones(len(r)),(r,c)),(NV,NV)); dg=np.asarray(A.sum(1)).ravel(); dg[dg==0]=1; AVG=sp.diags(1/dg)@A
def smoothW(W,n,mask):
    for _ in range(n): X=AVG@W; W=np.where(mask[:,None],.5*W+.5*X,W)
    return W
hm=np.zeros(NV,bool); hm[bodyv]=True
isface=W[:,BI['head']]>.98
W=smoothW(W,4,hm&~isface&(W[:,BI['hand0']]+W[:,BI['hand1']]<.98))
# 두 뼈 사이에 절반만 도는 관절 뼈를 끼운다: 팔꿈치·무릎·어깨·엉덩이가 접혀도 살이 덜 찌그러진다
def mid(a,b,m):
    wa,wb=W[:,BI[a]].copy(),W[:,BI[b]].copy(); s=wa+wb; t=np.where(s>1e-6,wb/np.maximum(s,1e-6),0)
    W[:,BI[a]]=s*np.maximum(0,1-2*t); W[:,BI[b]]=s*np.maximum(0,2*t-1); W[:,BI[m]]+=s*(1-np.abs(1-2*t))
for i in'01':
    mid('chest','uaT'+i,'sh'+i); mid('ua'+i,'fa'+i,'el'+i); mid('th'+i,'shin'+i,'kn'+i); mid('pelv','thT'+i,'hip'+i)
def bj(J,n,e='head'): return J[bones[n][e]]
def fist(V,J,s): # 손가락을 말아 주먹을 쥔다
    sf='.L' if s==0 else '.R'
    P={k:v.copy() for k,v in J.items()}
    k1,k5=bj(J,'finger2-1'+sf),bj(J,'finger5-1'+sf); wr=bj(J,'wrist'+sf); km=(k1+k5)/2
    d=nrm(km-wr); n=nrm(np.cross(k1-wr,k5-wr)); n=n if n[1]<0 else -n
    Rb={}
    def chain(names,axfn,angs):
        R=np.eye(3); t=np.zeros(3)
        for nm,ag in zip(names,angs):
            h=bj(J,nm+sf); ta=bj(J,nm+sf,'tail'); ax=axfn(nrm(ta-h)); 
            R2=rotv(ax,ag); # 휴식 자세 축으로 이 마디를 굽힌 뒤 부모 회전을 입힌다
            nR=R@R2; nt=R@(h-R2@h)+t; Rb[nm+sf]=(nR,nt); R,t=nR,nt
    D=np.pi/180
    for q,a in((2,(74,96,40)),(3,(78,96,40)),(4,(80,96,40)),(5,(82,94,38))):
        chain([f'finger{q}-{k}' for k in(1,2,3)],lambda dd:np.cross(dd,n),[x*D for x in a])
    side=nrm(k5-k1)
    # 엄지: 끝이 검지·중지 둘째 마디 바깥(손바닥 쪽)에 닿도록 세 마디 각도를 푼다
    from scipy.optimize import minimize
    def mp(q): R,t=Rb[f'finger{q}-2'+sf]; return R@((bj(J,f'finger{q}-2'+sf)+bj(J,f'finger{q}-2'+sf,'tail'))/2)+t
    t3,t2=mp(3)+n*.021-side*.004,mp(2)+n*.022-side*.016
    h1,h2,h3,he=[bj(J,x+sf) for x in('finger1-1','finger1-2','finger1-3')]+[bj(J,'finger1-3'+sf,'tail')]
    fx=nrm(np.cross(h2-h1,he-h3)); fx0=nrm(np.cross(nrm(h3-h2),n))
    def pose(x):
        th=np.linalg.norm(x[:3]); R1=rotv(x[:3],th) if th>1e-6 else np.eye(3); R2=R1@rotv(fx0,x[3]); R3=R2@rotv(fx0,x[4])
        p2=R1@(h2-h1)+h1; p3=R2@(h3-h2)+p2; pe=R3@(he-h3)+p3; return (R1,h1-R1@h1),(R2,p2-R2@h2),(R3,p3-R3@h3),p2,p3,pe
    def cost(x): q=pose(x); return 1e4*((q[5]-t3)@(q[5]-t3)+.8*((q[4]-t2)@(q[4]-t2)))+.15*(x[:3]@x[:3])+.05*((x[3]-.45)**2+(x[4]-.7)**2)+5*(min(0,x[3])**2+min(0,x[4])**2+max(0,x[4]-1.2)**2)
    best=min((minimize(cost,x0,method='Nelder-Mead',options={'maxiter':4000,'maxfev':6000}) for x0 in([0,0,0,.4,.6],[.3,0,0,.4,.6],[0,.3,0,.4,.6],[0,0,.3,.4,.6])),key=lambda r:r.fun)
    q=pose(best.x); print('thumb',np.round(best.x,2),'miss',np.round([np.linalg.norm(q[5]-t3),np.linalg.norm(q[4]-t2)],3))
    for nm,rt in zip(('finger1-1','finger1-2','finger1-3'),q): Rb[nm+sf]=rt
    X=np.zeros_like(V); ws=np.zeros(NV)
    for nm,l in WT.items():
        if nm in Rb: R,t=Rb[nm]
        else: R,t=np.eye(3),np.zeros(3)
        if not (nm in Rb or nm in('wrist'+sf,'lowerarm02'+sf) or nm.startswith('metacarpal') and nm.endswith(sf)): continue
        ix=np.array([v for v,_ in l],int); w=np.array([x for _,x in l]); X[ix]+=w[:,None]*(V[ix]@R.T+t); ws[ix]+=w
    m=ws>.5; V=V.copy(); V[m]=X[m]/ws[m][:,None]
    return V,{'d':d,'n':n,'side':side,'km':km,'wr':wr}
OUT=[]
for si,V in enumerate(SH):
    J=joints(V); y0=V[bodyv][:,1].min(); h=V[bodyv][:,1].max()-y0; sc=1.86/h; V=(V-[0,y0,0])*sc; J=joints(V)
    hd=[]
    for i in(0,1): V,q=fist(V,J,i); hd.append(q)
    hipm=(bj(J,'upperleg01.L')+bj(J,'upperleg01.R'))/2; shm=(bj(J,'upperarm01.L')+bj(J,'upperarm01.R'))/2
    B={}; GJ={} # 게임 관절의 바인드 위치
    yh=hipm[1]; pel=np.array([0,yh+.08,0]); GJ['PEL']=pel; GJ['CHE']=pel+[0,.46,0]
    k=(.46-.03+.08)/(shm[1]-yh); zoff=(hipm[2]+shm[2]+.02)/2 # 어깨 관절이 엉덩이보다 0.02 뒤
    XS=.95
    def torso(P): return np.stack([P[...,0]*XS,yh+(P[...,1]-yh)*k,P[...,2]-zoff],-1)
    TR={n:torso for n in('pelv','abd','chest')}
    eyes=(bj(J,'eye.L')+bj(J,'eye.R'))/2; top=V[bodyv][:,1].max()
    hc=np.array([0,top-.122,0]); hz=V[bodyv][V[bodyv][:,1]>hc[1]-.05]; hc[2]=(hz[:,2].min()+hz[:,2].max())/2-.004
    GJ['HEAD']=GJ['CHE']+[0,.22,.03]; TR['head']=lambda P,o=GJ['HEAD']-hc:P+o
    nb0=bj(J,'neck01'); TR['neck']=lambda P,a=torso(nb0),b=GJ['HEAD']-hc,m0=nb0,m1=bj(J,'head'):P+((a-m0)*(1-np.clip((P[...,1:2]-m0[1])/(m1[1]-m0[1]),0,1))+b*np.clip((P[...,1:2]-m0[1])/(m1[1]-m0[1]),0,1))
    meta={}
    for i,sf in enumerate(('.L','.R')):
        sg=1-2*i; I=str(i)
        S0,E0,W0=bj(J,'upperarm01'+sf),bj(J,'lowerarm01'+sf),bj(J,'wrist'+sf)
        H0,K0,A0,T0=bj(J,'upperleg01'+sf),bj(J,'lowerleg01'+sf),bj(J,'foot'+sf),(bj(J,'toe1-1'+sf)*.5+bj(J,'toe4-1'+sf)*.5)
        S1=GJ['CHE']+[sg*.19,-.03,-.02]; du,df=nrm(E0-S0),nrm(W0-E0); E1=S1+du*.31; W1=E1+df*.25
        H1=pel+[sg*.095,-.08,0]; dt,ds=nrm(K0-H0),nrm(A0-K0); K1=H1+dt*.455; A1=K1+ds*.455
        def seg(a,b,a1,b1):
            u=nrm(b-a); q=np.linalg.norm(b1-a1)/np.linalg.norm(b-a)
            return lambda P,a=a,a1=a1,u=u,q=q: P-a+a1+((P-a)@u)[...,None]*u*(q-1)
        ua,fa,th,sn=seg(S0,E0,S1,E1),seg(E0,W0,E1,W1),seg(H0,K0,H1,K1),seg(K0,A0,K1,A1)
        TR['uaT'+I]=TR['ua'+I]=ua; TR['sh'+I]=lambda P,a=torso,b=ua:(a(P)+b(P))/2
        TR['fa'+I]=TR['faT'+I]=fa; TR['el'+I]=lambda P,a=ua,b=fa:(a(P)+b(P))/2
        TR['thT'+I]=TR['th'+I]=th; TR['hip'+I]=lambda P,a=torso,b=th:(a(P)+b(P))/2
        TR['shin'+I]=sn; TR['kn'+I]=lambda P,a=th,b=sn:(a(P)+b(P))/2
        TR['hand'+I]=lambda P,o=W1-W0:P+o
        fs=.9; TR['foot'+I]=TR['toe'+I]=lambda P,a=A0,b=A1:(P-a)*fs+b
        F1=E1+df*.31
        GJ.update({'SH'+I:S1,'EL'+I:E1,'WR'+I:W1,'HA'+I:F1,'HIP'+I:H1,'KN'+I:K1,'FT'+I:A1,'BALL'+I:(T0-A0)*fs+A1})
        meta['el'+I]=nrm(np.cross(du,df)); meta['kn'+I]=nrm(np.cross(ds,dt)); meta['hd'+I]=hd[i]['d']; meta['hn'+I]=hd[i]['n']; meta['hs'+I]=hd[i]['side']
    X=np.zeros_like(V)
    for n in BN:
        w=W[:,BI[n]]; m=w>1e-5
        if m.any(): X[m]+=w[m][:,None]*TR[n](V[m])
    for g,nm in(('helper-l-eye','head'),('helper-r-eye','head')):
        ix=sorted({i for f,q in zip(F,G) if q==g for i in f}); X[ix]=TR['head'](V[ix])
    meta['eyeL']=TR['head'](bj(J,'eye.L')); meta['eyeR']=TR['head'](bj(J,'eye.R')); 
    e=X[sorted({i for f,q in zip(F,G) if q=='helper-l-eye' for i in f})]; meta['eyeC']=(e.min(0)+e.max(0))/2; meta['eyeRad']=float((e.max(0)-e.min(0)).max()/2)
    meta['mouth']=TR['head'](J['joint-mouth'] if 'joint-mouth' in J else bj(J,'jaw','tail'))
    print(si,'k',round(k,3),'up',round(np.linalg.norm(bj(J,'lowerarm01.L')-bj(J,'upperarm01.L')),3),'fo',round(np.linalg.norm(bj(J,'wrist.L')-bj(J,'lowerarm01.L')),3),'shX',np.round(bj(J,'upperarm01.L'),3),'floor',round(X[bodyv][:,1].min(),3),'top',round(X[bodyv][:,1].max(),3),'ank',np.round(GJ['FT0'],3),'ball',np.round(GJ['BALL0'],3))
    OUT.append((X,GJ,meta))
np.savez('stage1.npz',X=np.array([o[0] for o in OUT]),W=W,body=bodyv)
json.dump([[{k:np.round(v,5).tolist() for k,v in o[1].items()},{k:(np.round(v,5).tolist() if not np.isscalar(v) else v) for k,v in o[2].items()}] for o in OUT],open('stage1.json','w'))
if __name__=='__main__':
    fc=[f for f,g in zip(F,G) if g in('body','helper-l-eye','helper-r-eye')]; used=sorted({i for f in fc for i in f}); m={v:i for i,v in enumerate(used)}
    json.dump([{'p':np.round(o[0][used],4).ravel().tolist(),'i':[m[x] for f in fc for x in(f[0],f[1],f[2],f[0],f[2],f[3])]} for o in OUT],open('v2.json','w'))
