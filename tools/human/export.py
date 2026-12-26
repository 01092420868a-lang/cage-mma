# 게임에 넣을 자료: 정점·가중치·면, 반바지, 글러브
import numpy as np, json, base64, io
from PIL import Image
from skimage import measure
import scipy.sparse as sp
exec(open('bake.py').read().split("S=int(os.environ")[0])
BN=['pelv','abd','chest','neck','head']+[n+s for s in'01' for n in['sh','uaT','ua','el','fa','faT','hand','hip','thT','th','kn','shin','foot','toe']]; BI={n:i for i,n in enumerate(BN)}
def top4(W):
    ix=np.argsort(-W,1)[:,:4]; w=np.take_along_axis(W,ix,1); w/=w.sum(1,keepdims=True); q=np.round(w*255).astype(int); q[:,0]+=255-q.sum(1); return ix.astype('uint8'),q.astype('uint8')
used=np.unique(Q); m=-np.ones(NV,int); m[used]=np.arange(len(used)); Qp=m[Q]
key=Qp.astype(np.int64)*100000+QT; uk,inv=np.unique(key,return_inverse=True); inv=inv.reshape(Q.shape); ref=(uk//100000).astype('uint16'); uv=T[uk%100000]
Wu=W[used]; HANDW=Wu[:,[BI['hand0'],BI['hand1']]].sum(1); HEADW=Wu[:,[BI['head'],BI['neck']]].sum(1)
# ---- 반바지: 허리~허벅지 가운데 피부를 띄워 만든다
geo=[]
X0=XA[0][used]; GJ=BD[0][0]; yw=GJ['PEL'][1]+.075
def tpar(X,GJ):
    r=[]
    for i in'01': a,b=np.array(GJ['HIP'+i]),np.array(GJ['KN'+i]); r.append(((X-a)@(b-a))/((b-a)@(b-a)))
    return np.where(X[:,0]>0,r[0],r[1])
tp=tpar(X0,GJ); arm=Wu[:,[BI[n+s] for s in'01' for n in('sh','uaT','ua','el','fa','faT','hand')]].sum(1)
reg=(X0[:,1]<yw+.012)&(tp<.62)&(arm<.3)&(X0[:,1]>GJ['KN0'][1])
sf=np.array([reg[q].all() for q in Qp]); SQ=Qp[sf]
su=np.unique(SQ); sm=-np.ones(len(used),int); sm[su]=np.arange(len(su)); SQ=sm[SQ]
ed={}
for q in SQ:
    for a,b in zip(q,np.roll(q,-1)): ed[(min(a,b),max(a,b))]=ed.get((min(a,b),max(a,b)),0)+1
bd=np.zeros(len(su),bool)
for (a,b),c in ed.items():
    if c==1: bd[a]=bd[b]=True
E1=np.array(list(ed)); E1=np.concatenate([E1,E1[:,::-1]]); n=len(su)
be=np.array([k for k,c in ed.items() if c==1]); be=np.concatenate([be,be[:,::-1]])
def avg(E,n): A=sp.csr_matrix((np.ones(len(E)),(E[:,0],E[:,1])),(n,n)); d=np.asarray(A.sum(1)).ravel(); d[d==0]=1; return sp.diags(1/d)@A
AI=avg(E1[~bd[E1[:,0]]],n); AB=avg(be,n)
def nq(X,Q):
    N=np.zeros_like(X); a=np.cross(X[Q[:,2]]-X[Q[:,0]],X[Q[:,3]]-X[Q[:,1]])
    for k in range(4): np.add.at(N,Q[:,k],a)
    return nrm(N)
SW=Wu[su].copy()
SHX=[]
for si in(0,1):
    X=XA[si][used][su]; gj=BD[si][0]; P=X.copy(); t=tpar(X,gj); down=np.clip((yw-X[:,1])/.09,0,1)
    off=.004+.007*down+.018*np.clip(t/.55,0,1)
    for it in range(60):
        Y=np.where(bd[:,None],AB@P,AI@P); P=.5*P+.5*Y; Nn=nq(P,SQ); d=((P-X)*Nn).sum(1); P+=Nn*np.maximum(0,off-d)[:,None]
        # 허리선과 밑단은 가지런히
        top=bd&(X[:,1]>gj['PEL'][1]); P[top,1]=.7*P[top,1]+.3*(gj['PEL'][1]+.082)
    # 주름: 허벅지 둘레로 얕은 물결
    ang=np.arctan2(P[:,2],np.abs(P[:,0])-.12); P+=nq(P,SQ)*(.0032*np.sin(ang*7+P[:,0]*9)*np.clip(t/.4,0,1))[:,None]
    SHX.append(P); print('shorts',len(su),'loosest',round(float(((P-X)*nq(P,SQ)).sum(1).max()),3),'min',round(float(((P-X)*nq(P,SQ)).sum(1).min()),4))
AS=avg(E1,n)
for _ in range(4): SW=.5*SW+.5*(AS@SW)
# 가랑이 가운데는 골반, 1cm 옆은 허벅지만 따라가면 깊이 숙일 때 가운데가 혹처럼 남는다: 그 부근만 더 푼다
_c=np.clip((.085-np.abs(SHX[0][:,0]))/.05,0,1)*np.clip((GJ['HIP0'][1]+.05-SHX[0][:,1])/.06,0,1)*.9
for _ in range(26): SW=SW+_c[:,None]*.5*(AS@SW-SW)
P=SHX[0]; su_u=(np.arctan2(P[:,0],P[:,2])/np.pi*.5+.5); hemy=np.where(P[:,0]>0,1,1); 
tt=tpar(X0[su],GJ); vlow=np.clip((GJ['PEL'][1]+.082-P[:,1])/(GJ['PEL'][1]+.082-P[bd&(X0[su][:,1]<GJ['PEL'][1])][:,1].mean()),0,1); suv=np.column_stack([su_u,1-vlow])
# 옆솔기에서 u가 -π↔π로 넘어가는 뒤쪽 면: 정점을 복제한다
SQ2=SQ.copy(); extra=[]; em={}
for k,q in enumerate(SQ):
    u=suv[q,0]
    if u.max()-u.min()>.5:
        for c in range(4):
            if u[c]<.5:
                if q[c] not in em: em[q[c]]=n+len(extra); extra.append(q[c])
                SQ2[k,c]=em[q[c]]
sref=np.concatenate([np.arange(n),np.array(extra,int)]); suv2=np.concatenate([suv,suv[extra]+[1,0]]) if extra else suv
# 반바지 아래 피부는 뺀다(가장자리 두 줄은 남긴다)
core=reg.copy()
AN=sp.csr_matrix((np.ones(len(e)),(m[e[:,0]],m[e[:,1]])),(len(used),len(used)))
for _ in range(2): core&=~(np.asarray((AN@(~core).astype(float)))>0)
keep=np.array([not core[q].all() for q in Qp]); keep_all=Qp
iq=inv
fh=np.array([HEADW[q].mean()>.5 for q in Qp]); fa=np.array([HANDW[q].mean()>.6 for q in Qp])
g_body=iq[keep&~fh&~fa]; g_hand=iq[keep&fa]; g_head=iq[keep&fh]
print('body',len(g_body),'hand',len(g_hand),'head',len(g_head),'shorts',len(SQ),'uvverts',len(ref),'pos',len(used))
# ---- 글러브: 거리장을 뜬다. 국소 좌표 d(주먹 앞) p(손바닥 쪽) t(엄지 쪽)
def grid(lo,hi,h): return np.stack(np.meshgrid(*[np.arange(a,b+h,h) for a,b in zip(lo,hi)],indexing='ij'),-1)
smin=lambda a,b,k:(lambda h:b*(1-h)+a*h-k*h*(1-h))(np.clip(.5+.5*(b-a)/k,0,1))
def ell(P,c,r): q=(P-np.array(c))/np.array(r); k0=np.linalg.norm(q,axis=-1); k1=np.linalg.norm(q/np.array(r),axis=-1); return k0*(k0-1)/np.maximum(k1,1e-6)
def cap(P,a,b,r0,r1): a,b=np.array(a),np.array(b); ba=b-a; h=np.clip(((P-a)@ba)/(ba@ba),0,1); return np.linalg.norm(P-a-h[...,None]*ba,axis=-1)-(r0+(r1-r0)*h)
def tube(P,x0,x1,ry,rz): q=np.sqrt((P[...,1]/ry)**2+(P[...,2]/rz)**2); d=(q-1)*min(ry,rz); dx=np.maximum(x0-P[...,0],P[...,0]-x1); return np.where((d>-.006)&(dx>-.006),np.sqrt(np.maximum(d+.006,0)**2+np.maximum(dx+.006,0)**2)-.006,np.maximum(d,dx))
def rbox(P,c,b,r): q=np.abs(P-np.array(c))-np.array(b)+r; return np.linalg.norm(np.maximum(q,0),axis=-1)+np.minimum(q.max(-1),0)-r
def mc(f,lo,hi,h):
    g=grid(lo,hi,h); D=f(g); v,fc,nn,_=measure.marching_cubes(D,0,spacing=(h,)*3); v=v+np.array(lo); ee=1e-4
    gr=np.stack([f(v+np.eye(3)[k]*ee)-f(v-np.eye(3)[k]*ee) for k in range(3)],-1); return v,fc[:,::-1],nrm(gr)
def boxing(P):
    a=ell(P,(.092,-.002,-.004),(.070,.055,.064)); b=ell(P,(.078,.034,-.006),(.050,.040,.056)); c=ell(P,(.038,.004,-.002),(.055,.044,.052)); q=smin(smin(a,b,.02),c,.03)
    th=cap(P,(.030,.022,.046),(.094,.044,.050),.022,.0225); q=smin(q,th,.007)
    cu=tube(P,-.078,.012,.040,.042); return smin(q,cu,.012)
def mma(P):
    pad=rbox(P,(.074,-.020,-.004),(.040,.013,.044),.012); kn=rbox(P,(.098,.000,-.004),(.0135,.028,.043),.012); q=smin(pad,kn,.014)
    palm=rbox(P,(.038,.000,-.002),(.040,.026,.043),.018); q=smin(q,palm,.012); cu=tube(P,-.060,.010,.0325,.0365); return smin(q,cu,.012)
GL=[]
for nm,f,lo,hi,h in(('box',boxing,(-.1,-.08,-.09),(.19,.1,.1),.0092),('mma',mma,(-.1,-.07,-.08),(.15,.07,.08),.0072)):
    v,fc,nn=mc(f,lo,hi,h); vol=np.einsum('ij,ij->i',v[fc[:,0]],np.cross(v[fc[:,1]],v[fc[:,2]])).sum()
    if vol<0: fc=fc[:,::-1]
    # 색 구역: 0 가죽, 1 손목 띠
    x=v[:,0]; zone=np.where((x<-.012)&(x>-.062) if nm=='box' else (x<-.012)&(x>-.046),1,0); print(nm,len(v),len(fc),'vol',round(vol/6*1e6)); GL.append((v,fc,nn,zone))
np.savez('stage2.npz',ref=ref,uv=uv,g_body=g_body,g_hand=g_hand,g_head=g_head,allq=Qp,SQ=SQ2,sref=sref,suv=suv2)
buf=[]; off=[0]; MAP={}
def put(k,a): a=np.ascontiguousarray(a); b=a.tobytes(); pad=(-len(b))%4; MAP[k]=[off[0],int(a.size),a.dtype.str]; buf.append(b+b'\0'*pad); off[0]+=len(b)+pad
qz=lambda P:np.round(P*16000).astype('<i2')
wi,ww=top4(Wu); si_,sw_=top4(SW)
for k in(0,1): put(f'p{k}',qz(XA[k][used])); put(f's{k}',qz(SHX[k]))
put('ref',ref.astype('<u2')); put('uv',np.round(uv*65535).astype('<u2')); put('wi',wi); put('ww',ww)
for n_,a in(('qb',g_body),('qh',g_hand),('qf',g_head),('qa',Qp),('sq',SQ2)): put(n_,a.astype('<u2'))
put('sref',sref.astype('<u2')); put('suv',np.round(suv2*30000).astype('<u2')); put('si',si_); put('sw',sw_)
for (v,fc,nn,zn),nm in zip(GL,('gb','gm')): put(nm+'p',qz(v)); put(nm+'n',np.round(nn*127).astype('i1')); put(nm+'z',zn.astype('u1')); put(nm+'i',fc.astype('<u2'))
# ---- 머리카락: 두피 면과 정점마다의 털 길이 비율(0~255)
HL=[]
for k in(0,1):
    X=XA[k][used][ref]; mt=BD[k][1]; hc=BD[k][0]['HEAD']; ph=np.degrees(np.arctan2(np.abs(X[:,0]),X[:,2]-hc[2])); up=X[:,1]-mt['eyeC'][1]-hairline(ph); sd=ss((ph-48)/16)
    HL.append(ss((up+.003)/.012)*((1-sd)+sd*(.15+.85*ss(up/.07)))*(HEADW[ref]>.8))
hqf=np.array([(HL[0][q].max()>0) or (HL[1][q].max()>0) for q in g_head]); hq=g_head[hqf]; hs=np.unique(hq); hm=-np.ones(len(ref),int); hm[hs]=np.arange(len(hs))
put('hs',hs.astype('<u2')); put('hq',hm[hq].astype('<u2'))
for k in(0,1): put(f'h{k}',np.round(HL[k][hs]*255).astype('u1'))
print('hair',len(hs),len(hq))
b64=base64.b64encode(b''.join(buf)).decode()
import os
TS=int(os.environ.get('OUT','1024')); tx=[]
for k in(0,1):
    im=Image.open(f'skin{k}.png').resize((TS,TS),Image.LANCZOS); bb=io.BytesIO(); im.save(bb,'JPEG',quality=84); tx.append(base64.b64encode(bb.getvalue()).decode())
meta=[{'j':BD[k][0],'m':{q:v for q,v in BD[k][1].items()}} for k in(0,1)]
js="// 사람 몸 자료. tools/human/ 으로 만든다. 원본: MakeHuman 기본 메쉬와 체형 자료(CC0 1.0, www.makehumancommunity.org)\nconst HUMAN = { bones: "+json.dumps(BN)+", map: "+json.dumps(MAP)+", meta: "+json.dumps(meta)+",\n tex: ['"+tx[0]+"',\n '"+tx[1]+"'],\n bin: '"+b64+"' };\n"
open('human.js','w').write(js); print('bytes',len(js),'geo',len(b64),'tex',[len(t) for t in tx])
