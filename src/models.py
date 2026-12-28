"""At ve fil modellerini uretir (SDF + marching cubes) -> data/models.json"""
import numpy as np, json, base64
from scipy.ndimage import distance_transform_edt, gaussian_filter, map_coordinates
from scipy.interpolate import splprep, splev
from skimage.measure import marching_cubes
from skimage.draw import polygon2mask

def pack(vol, lvl, org, s):
    v,f,_,_ = marching_cubes(vol, lvl)
    g=[map_coordinates(a, v.T, order=1) for a in np.gradient(vol)]
    n=np.stack(g,1); n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9
    p=v*s+org
    # yonelim: normaller disa baksin
    a,b,c=p[f[:,0]],p[f[:,1]],p[f[:,2]]
    if np.mean(np.sum(np.cross(b-a,c-a)*n[f[:,0]],1))<0: f=f[:,::-1]
    e=lambda a,t: base64.b64encode(a.astype(t).tobytes()).decode()
    print(len(v),len(f))
    return dict(p=e(p,'<f4'),n=e(n,'<f4'),i=e(f,'<u4'))

s=0.0105
# ---- AT ----
def spl(P,n=400,closed=True):
    P=np.array(P+[P[0]] if closed else P,float); t,_=splprep(P.T,s=0,per=closed,k=3)
    return np.stack(splev(np.linspace(0,1,n),t),1)
body=[(-.27,.16),(-.31,.36),(-.31,.58),(-.26,.80),(-.17,.98),(-.06,1.10),(.03,1.15),(.12,1.12),(.20,1.02),(.30,.88),
      (.405,.755),(.435,.675),(.40,.605),(.325,.585),(.255,.575),(.17,.63),(.09,.635),(.045,.575),(.09,.47),(.18,.34),(.25,.16)]
X=np.arange(-.45,.58,s); Y=np.arange(.10,1.42,s); Z=np.arange(-.34,.34+s/2,s)
def mask(C): return polygon2mask((len(X),len(Y)), (C-[X[0],Y[0]])/s)
m=mask(spl(body)); d=distance_transform_edt(m)*s-distance_transform_edt(~m)*s
gx,gy=np.meshgrid(X,Y,indexing='ij')
sm=lambda a,b,x: (lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
T=.27-.11*sm(.15,.75,gy)                       # boyun
T=T-.045*sm(.15,.42,gx)*sm(.5,.62,gy)         # burun ince
blob=lambda x,y,r:np.exp(-((gx-x)**2+(gy-y)**2)/r**2)
T=T+.035*blob(.12,.80,.11)                    # yanak
w=.15; q=np.clip(d/w,0,1); h=T*np.sqrt(np.clip(1-(1-q)**2,0,1))
back=spl([(-.31,.30),(-.31,.58),(-.26,.80),(-.17,.98),(-.06,1.10),(.03,1.15)],500,False)
D=np.full(gx.shape,9.);A=np.zeros_like(D)
for k,(x,y) in enumerate(back):
    r=np.hypot(gx-x,gy-y); c=r<D; D[c]=r[c]; A[c]=k/500
mane=sm(.15,.12,D)*sm(.02,.08,A)
h=h+mane*(.016+.016*np.sin(A*2*np.pi*8.5+D*24))
h=h-.035*np.exp(-((D-.155)/.014)**2)*sm(.05,.15,A)*sm(1,.9,A)     # yele cizgisi
h=h-.03*blob(.385,.70,.028)                                         # burun deligi
def seg(a,b,r):
    a,b=np.array(a),np.array(b); t=np.clip(((gx-a[0])*(b-a)[0]+(gy-a[1])*(b-a)[1])/np.sum((b-a)**2),0,1)
    return np.exp(-((gx-a[0]-t*(b-a)[0])**2+(gy-a[1]-t*(b-a)[1])**2)/r**2)
h=h-.04*seg((.44,.645),(.30,.665),.014)                            # agiz
h=h-.022*seg((.20,.70),(.05,.70),.018)                              # cene
h=h+.022*seg((.10,1.0),(.21,.935),.028) - .02*blob(.165,.925,.035)  # kas / goz cukuru
h=np.where(d>0,np.maximum(h,.004),d)
vol=np.abs(Z)[None,None,:]-h[:,:,None]
gx3,gy3,gz3=np.meshgrid(X,Y,Z,indexing='ij')
# kulaklar
for sg in(-1,1):
    c=np.array([-.005,1.07,.075*sg]); tip=np.array([.035,1.33,.105*sg]); ax=tip-c; L=np.linalg.norm(ax); ax/=L
    rx,ry,rz=gx3-c[0],gy3-c[1],gz3-c[2]; u=rx*ax[0]+ry*ax[1]+rz*ax[2]
    rad=np.sqrt(np.maximum(rx**2+ry**2+rz**2-u*u,0)); R=.075*np.sqrt(np.clip(1-u/L,0,1))
    ear=np.where((u>-.05)&(u<L),rad-R,.1)
    k=.03; hh=np.clip(.5+.5*(vol-ear)/k,0,1); vol=vol*(1-hh)+ear*hh-k*hh*(1-hh)
vol=gaussian_filter(np.clip(vol,-.15,.15),.9)
vol[:,0,:]=.1
kn=pack(vol,0,np.array([X[0],Y[0],Z[0]]),s)
# ---- FIL basligi (kesikli) ----
s2=.0085
X=np.arange(-.27,.27,s2);Y=np.arange(.80,1.40,s2)
x,y,z=np.meshgrid(X,Y,X,indexing='ij'); r=np.hypot(x,z)
prof=spl([(.10,.80),(.135,.86),(.20,.94),(.225,1.03),(.20,1.13),(.135,1.23),(.06,1.305),(.0,1.33)],300,False)
R=np.interp(Y,prof[:,1],prof[:,0],right=-.05)
vol=(r-R[None,:,None])*.8
nrm=np.array([.62,.785]); u=(x-.03)*nrm[0]*-1+(y-1.10)*nrm[1]
slit=np.maximum(np.abs(u)-.022, .0-(x-.0))
vol=np.maximum(vol,-slit)
vol=gaussian_filter(np.clip(vol,-.1,.1),.8); vol[:,0,:]=.1
bi=pack(vol,0,np.array([X[0],Y[0],X[0]]),s2)
json.dump(dict(knight=kn,bishop=bi),open('data/models.json','w'))
