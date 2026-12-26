import numpy as np, json, sys, os
from PIL import Image, ImageFilter
import trimesh, scipy.sparse as sp
from mh import *
V0,T,F,FT,G=load(); z=np.load('stage1.npz'); XA=z['X']; W=z['W']; BD=json.load(open('stage1.json'))
def nrm(v): return v/(np.linalg.norm(v,axis=-1,keepdims=True)+1e-12)
ss=lambda x:(lambda t:t*t*(3-2*t))(np.clip(x,0,1))
Q=np.array([f for f,g in zip(F,G) if g=='body']); QT=np.array([f for f,g in zip(FT,G) if g=='body'])
uvc=T[QT].mean(1); cav=(uvc[:,0]>.755)&(uvc[:,1]<.14); Q=Q[~cav]; QT=QT[~cav] # 입안은 뺀다
NV=len(V0); e=np.concatenate([Q[:,[0,1]],Q[:,[1,2]],Q[:,[2,3]],Q[:,[3,0]]]); e=np.concatenate([e,e[:,::-1]])
A=sp.csr_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(NV,NV)); A.data[:]=1; dg=np.asarray(A.sum(1)).ravel(); dg[dg==0]=1; AVG=sp.diags(1/dg)@A
def normals(X,Q):
    n=np.zeros_like(X); a=np.cross(X[Q[:,2]]-X[Q[:,0]],X[Q[:,3]]-X[Q[:,1]])
    for k in range(4): np.add.at(n,Q[:,k],a)
    return nrm(n)
def tdisp(name):
    D=np.zeros((NV,3)); target(D,name,1); m=np.linalg.norm(D,axis=1); return m/m.max()
lipm=np.clip((tdisp('mouth/mouth-lowerlip-volume-incr')+tdisp('mouth/mouth-upperlip-volume-incr'))*2.2,0,1)
rng=np.random.default_rng(7)
def noise(S,n,seed): # 이음매 있는 흐린 잡음
    r=np.random.default_rng(seed).random((n,n)); im=Image.fromarray((r*255).astype('uint8')).resize((S,S),Image.BICUBIC); return np.asarray(im)/255.
def hairline(ph): # 눈높이에서 잰 머리선 높이(m). ph: 앞 0°, 귀 90°, 뒤 180°
    return np.interp(ph,[0,20,34,44,53,62,70,78,86,96,108,122,136,150,180],[.070,.072,.077,.074,.060,.040,.018,.000,.000,.013,.012,-.006,-.028,-.045,-.052])
S=int(os.environ.get('TEX','2048')); tri=np.concatenate([Q[:,[0,1,2]],Q[:,[0,2,3]]]); trt=np.concatenate([QT[:,[0,1,2]],QT[:,[0,2,3]]])
def raster(attr): # attr: NV×C → S×S×C
    out=np.zeros((S,S,attr.shape[1])); hit=np.zeros((S,S),bool); uv=T*[S,-S]+[0,S]
    for t,u in zip(tri,trt):
        p=uv[u]; x0,y0=np.floor(p.min(0)-1).astype(int); x1,y1=np.ceil(p.max(0)+1).astype(int); x0=max(x0,0);y0=max(y0,0);x1=min(x1,S-1);y1=min(y1,S-1)
        X,Y=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5); a,b,c=p; d=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
        if abs(d)<1e-9: continue
        l0=((b[1]-c[1])*(X-c[0])+(c[0]-b[0])*(Y-c[1]))/d; l1=((c[1]-a[1])*(X-c[0])+(a[0]-c[0])*(Y-c[1]))/d; l2=1-l0-l1
        m=(l0>-.02)&(l1>-.02)&(l2>-.02)
        if not m.any(): continue
        yy,xx=np.nonzero(m); v=l0[m][:,None]*attr[t[0]]+l1[m][:,None]*attr[t[1]]+l2[m][:,None]*attr[t[2]]; out[y0+yy,x0+xx]=v; hit[y0+yy,x0+xx]=True
    return out,hit
def ao(X,N,rays=128,dist=.3):
    mesh=trimesh.Trimesh(X,tri,process=False); vs=np.unique(Q); o=X[vs]+N[vs]*.0015; acc=np.zeros(len(vs))
    from trimesh.ray.ray_pyembree import RayMeshIntersector
    R=RayMeshIntersector(mesh)
    for k in range(rays):
        d=rng.normal(size=(len(vs),3)); d=nrm(nrm(d)+N[vs]); loc,ir,_=R.intersects_location(o,d,multiple_hits=False); h=np.full(len(vs),9.); h[ir]=np.linalg.norm(loc-o[ir],axis=1); acc+=np.clip(h/dist,0,1)**.6
    r=np.ones(NV); r[vs]=acc/rays; return r
SRGB=lambda h:np.array([h>>16&255,h>>8&255,h&255])/255.
PAL=[dict(skin=0xa06c49,red=0x9c4a38,lip=0x8a4d42,hair=0x17110d,ar=0x7a4836,stub=.34,fade=1,brow=1.),dict(skin=0xc6967a,red=0xc9705c,lip=0xb56a60,hair=0x3b2819,ar=0xa86a58,stub=.24,fade=0,brow=.9)]
out={}
for si in(0,1):
    X=XA[si]; GJ,meta=BD[si]; N=normals(X,Q); pal=PAL[si]
    f=f'ao{si}.npy'
    ck=float(np.abs(X).sum())
    if os.path.exists(f) and abs(np.load(f)[-1]-ck)<1e-6: AO=np.load(f)[:-1]
    else: AO=ao(X,N); np.save(f,np.append(AO,ck))
    def cavn(n):
        Y=X.copy()
        for _ in range(n): Y=AVG@Y
        return ((Y-X)*N).sum(1)
    c1,c2=cavn(5),cavn(26)
    def hp(c,n):
        q=c[:,None]
        for _ in range(n): q=AVG@q
        return c-q[:,0]
    c1=hp(c1,14)/.0016; c2=hp(c2,60)/.0055
    at=np.column_stack([X,N,AO,np.clip(c1,-2,2),np.clip(c2,-2,2),lipm,W[:,3]+W[:,4],W[:,[BN for BN in range(5,W.shape[1]) if (BN-5)%14==6]].sum(1)])
    M,hit=raster(at); P=M[...,:3]; Nn=M[...,3:6]; aoT=M[...,6]; k1=M[...,7]; k2=M[...,8]; lip=M[...,9]; hd=M[...,10]; hand=M[...,11]
    x,y,zz=P[...,0],P[...,1],P[...,2]; ax=np.abs(x)
    n1,n2,n3=noise(S,24,1),noise(S,110,2),np.random.default_rng(3).random((S,S)); n4=noise(S,S//3,5)
    col=np.ones((S,S,3))*SRGB(pal['skin'])
    red=SRGB(pal['red'])
    ey=np.array(meta['eyeC']); hc=np.array(GJ['HEAD']); mo_y=X[lipm>.6][:,1].mean(); mo_z=X[lipm>.6][:,2].max()
    face=ss((hd-.7)/.3)*ss((zz-(hc[2]+.02))/.04)
    def g(cx,cy,r,s=1): return np.exp(-(((ax-cx)/r)**2+((y-cy)/(r*s))**2))*face
    R=.22*g(.045,ey[1]-.045,.026)+.3*g(0,ey[1]-.042,.016,1.1)*ss((zz-hc[2]-.09)/.02) # 볼, 코
    # 팔꿈치·무릎·손마디·귀는 붉다
    for i in'01':
        for j,r,a in(('EL',.05,.25),('KN',.06,.22),('HA',.05,.2)): d=np.linalg.norm(P-np.array(GJ[j+i]),axis=-1); R=R+a*np.exp(-(d/r)**2)
    R=R+.25*ss((ax-.075)/.01)*ss((hd-.8)/.2)*(np.abs(y-ey[1]+.02)<.045) # 귀
    R=np.clip(R+(n1-.5)*.16,0,1)[...,None]; col=col*(1-R)+red*R
    # 오목한 곳은 어둡고 붉게, 볼록한 곳은 밝게: 근육 윤곽
    bodyw=1-hd
    cv=np.clip(k1,-1,1.6)*.075*(1-.3*hd)+np.clip(k2,-1,1.4)*.10*bodyw
    col=col*np.clip(1-cv,.5,1.25)[...,None]**np.array([1,1.25,1.35])
    a=.52+.48*np.clip((aoT-.18)/.62,0,1); col=col*(a[...,None]**np.array([.75,1.05,1.15]))
    col*=1+((n2-.5)*.04+(n4-.5)*.05+(n3-.5)*.05)[...,None]
    fr=(noise(S,300,11)>.83)&(noise(S,40,12)>.5); col*=1-(.03*fr)[...,None]
    # 젖꼭지
    for cu,cv_ in((333/1024,1-308/1024),(446/1024,1-308/1024)):
        U,VV=np.meshgrid((np.arange(S)+.5)/S,1-(np.arange(S)+.5)/S); d=np.hypot(U-cu,VV-cv_)*1024; w=(ss((13-d)/5)*.75)[...,None]; col=col*(1-w)+SRGB(pal['ar'])*w
    # 입술
    lw=(ss((lip-.25)/.4)*.62*face)[...,None]; lc=SRGB(pal['lip'])*(1-.35*np.clip(k1,0,1.5))[...,None]*(.9+.2*n4)[...,None]; col=col*(1-lw)+lc*lw
    hair=SRGB(pal['hair'])
    # 수염 자국: 턱·콧수염 자리
    chk=np.clip((ax-.02)/.05,0,1); st=ss((mo_y+.030-.030*np.sin(chk*np.pi)+.03*chk-y)/.022)*ss((y-(mo_y-.085))/.03)*ss((zz-(hc[2]-.0))/.04)*ss((hd-.35)/.3); st=st*(1-ss((lip-.12)/.2)); st=st*(1-.5*ss((ax-.03)/.02)*ss((y-mo_y+.02)/.03)*(1-ss((ax-.055)/.015)))
    sp_=(.55+.9*(n4>.52))*(.8+.4*n3); w=np.clip(st*pal['stub']*sp_,0,.8)[...,None]; col=col*(1-w)+(hair*.8+SRGB(0x3a3d44)*.2)*w
    # 눈썹
    bx=(ax-(ey[0]-.021))/.056; by=ey[1]+.0205+.0055*np.sin(np.clip(bx,0,1)*np.pi*.72)-.004*np.clip(bx-.7,0,1)*3; th_=.0036*(1-.62*np.clip(bx,0,1)); strokes=noise(S,S//2,21)
    bw=ss((bx+.02)/.12)*ss((1.02-bx)/.25)*ss((th_+.002-np.abs(y-by))/.0028)*face*(.25+.95*strokes)*pal['brow']; bw=np.clip(bw,0,.82)[...,None]; col=col*(1-bw)+hair*bw
    # 눈꺼풀 가장자리: 속눈썹 그늘
    for sx in(1,): d=np.sqrt(((ax-ey[0])/.0165)**2+((y-ey[1]-.0005)/.0068)**2); w=(np.exp(-((d-1.0)/.22)**2)*.5*face*ss((y-ey[1]+.004)/.006))[...,None]; col=col*(1-w)+np.array([.09,.055,.045])*w
    # 머리카락(짧게 민 머리): 이마선은 눈 위, 관자놀이에서 들어가고 귀 앞뒤로 내려온다
    ph=np.degrees(np.arctan2(ax,zz-hc[2]+.0)); hy=hairline(ph)
    hw=ss((y-(ey[1]+hy+(n4-.5)*.003+(n2-.5)*.003))/(.016))*ss((hd-.5)/.3)*(ax<.2)
    sd=ss((ph-48)/16); up=y-(ey[1]+hy); fade=(1-sd)+sd*(.22+.78*ss((up+.004)/(.062 if pal['fade'] else .048))) # 옆과 뒤는 아래로 갈수록 짧아져 살이 비친다
    w=np.clip(hw*fade*(.80+.32*n4)*(.92+.16*n3),0,.97)[...,None]; col=col*(1-w)+hair*(.75+.6*n4)[...,None]*w
    # 손톱은 생략. 빈 텍셀은 이웃 색으로 번지게
    col=np.clip(col,0,1); im=col.copy(); h=hit.copy()
    for _ in range(12):
        acc=np.zeros_like(im); ct=np.zeros((S,S))
        for dx,dy in((1,0),(-1,0),(0,1),(0,-1)): q=np.roll(h,(dy,dx),(0,1)); acc+=np.roll(im,(dy,dx),(0,1))*q[...,None]; ct+=q
        m=(~h)&(ct>0); im[m]=acc[m]/ct[m][:,None]; h|=m
    im[~h]=SRGB(pal['skin']); Image.fromarray((im*255).astype('uint8')).save(f'skin{si}.png'); np.save(f'hw{si}.npy',0)
    print('tex',si)
