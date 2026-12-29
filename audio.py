"""Sentez ses efektleri (telifsiz, tamami kodla uretilir): python src/audio.py puzzle.json out.wav"""
import numpy as np, sys, json
from scipy.signal import butter,sosfilt,fftconvolve
from scipy.io import wavfile
P=json.load(open(sys.argv[1],encoding='utf-8'));T=P['T'];MATE=P['mate']
SR=48000;N=int(SR*T['end']);rng=np.random.default_rng(3);L=np.zeros((N,2));
MV=T['moves'];HIT=T['hit'];FALL=T['fall'];F=T['fin'];CL=T['close'];END=T['end'];ST=int(T['stop'])
def flt(x,f,k): return sosfilt(butter(2,f,k,fs=SR,output='sos'),x)
def tt(d): return np.arange(int(d*SR))/SR
def add(t,x,g=1,pan=0,rev=0):
    i=int(t*SR);x=x[:max(N-i,0)];L[i:i+len(x),0]+=x*g*(1-max(pan,0));L[i:i+len(x),1]+=x*g*(1+min(pan,0))
    if rev: S[i:i+len(x)]+=x*g*rev
S=np.zeros(N)
def boom(f0=95,f1=36,d=1.4,dec=3.2):
    t=tt(d);f=f1+(f0-f1)*np.exp(-t*14);return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*dec)
def noise(d): return rng.standard_normal(int(d*SR))
def whoosh(d,lo=300,hi=3500,peak=.6):
    t=tt(d);n=noise(d);a=flt(n,[lo,hi*.4],'band');b=flt(n,[hi*.4,hi],'band');k=t/d;env=np.where(k<peak,(k/peak)**2,((1-k)/(1-peak))**1.5);return (a*(1-k)+b*k)*env
def tok(): # tahta tas sesi
    t=tt(.25);x=sum(a*np.sin(2*np.pi*f*t)*np.exp(-t*d) for f,a,d in[(410,1,38),(930,.6,55),(1720,.35,80),(170,.9,30)]);return x+flt(noise(.25),2500,'high')*np.exp(-t*220)*.5
def tick(hot): 
    t=tt(.12);f=1900 if hot else 1500;return (np.sin(2*np.pi*f*t)+.5*np.sin(2*np.pi*f*2.01*t))*np.exp(-t*70)+flt(noise(.12),4000,'high')*np.exp(-t*300)*.4
def bell(f,d=2.2,dec=2.6):
    t=tt(d);return sum(a*np.sin(2*np.pi*f*r*t)*np.exp(-t*dec*q) for r,a,q in[(1,1,1),(2,.5,1.5),(3.01,.25,2.4),(4.2,.12,3.5)])
# fon: karanlik surekli ses
t=np.arange(N)/SR
dr=sum(a*np.sin(2*np.pi*f*t+p) for f,a,p in[(55,.8,0),(55.35,.6,1),(82.4,.35,2),(110.3,.22,.5),(130.8,.13,1.2)])*(1+.18*np.sin(2*np.pi*.23*t))
dr+=flt(rng.standard_normal(N),220,'low')*1.2
env=np.interp(t,[0,.05,ST,ST+.2,F-.1,HIT-.15,HIT-.02,HIT+.01,CL-.05,CL+.25,END-.8,END],[.6,1,1,.7,.9,1.5,0,.25,.3,.7,.6,0]);add(0,dr*env,.055)
# kanca: vurus + kalp atisi
add(.08,boom(),.62,rev=.3)
for a in(.36,.70): add(a,boom(120,48,.5,9),.55); 
for a in(1.15,1.33,1.72): add(a,boom(80,45,.35,12),.38)
add(1.75,whoosh(1.2),.17,rev=.2)
# hamleler
for i,(a,b) in enumerate(MV[:-1]):
    add(a,whoosh(b-a,400,2600,.7),.07);add(b-.03,tok(),.42,rev=.35);add(b-.03,boom(150,70,.25,16),.3)
for a,b in MV[1:-1:2]: add(b,bell(659,1.2,4),.07,rev=.5)
add(4.05,boom(110,45,.8,6),.45,rev=.2);add(3.8,whoosh(.35,600,5000,.8),.1)
# geri sayim: once hafif nabiz, son 3 sn tik
for s in range(4,ST-3): add(s+.0,boom(70,50,.3,14),.26)
for s in(ST-3,ST-2,ST-1):
    add(s,tick(1),.34,rev=.12);add(s,boom(85,50,.35,12),.36);add(s+.5,tick(0),.13)
add(ST-1.0,whoosh(1.0,500,6000,.96),.09)
x=tt(.7);add(ST+0.0,(np.sign(np.sin(2*np.pi*196*x))*.4+np.sin(2*np.pi*98*x))*np.exp(-x*6),.2,rev=.4);add(ST+.1,boom(),.4)
# son darbe: yukselis, sessizlik, carpma
d=1.02;x=tt(d);f=160*2**(x/d*2.3);add(F+.05,(np.sin(2*np.pi*np.cumsum(f)/SR)*.5+np.sin(2*np.pi*np.cumsum(f*1.5)/SR)*.3)*(x/d)**2,.16,rev=.3);add(F,whoosh(1.1,400,8000,.95),.24)
add(F+.02,boom(100,42,.7,6),.4);add(F+.24,boom(120,45,.7,6),.5)
add(HIT-.03,boom(150,30,2.4,1.9),1.0,rev=.35);x=tt(1.6);add(HIT-.02,flt(noise(1.6),[150,7000],'band')*np.exp(-x*7),.34,rev=.6);add(HIT-.02,tok(),.8,rev=.5)
for k in range(26): add(HIT+.05+rng.random()*.9,bell(1800+rng.random()*3600,.4,14),.018,pan=rng.random()*1.6-.8,rev=.6)
if MATE: add(FALL+.6,tok(),.6,rev=.4);add(FALL+.6,boom(170,60,.4,10),.45);add(FALL+.78,tok(),.28,rev=.3);add(FALL+.96,tok(),.13)
# kapanis: parlak akor
for j,f in enumerate([220,277.2,329.6,440,554.4,659.3]): add(CL+j*.035,bell(f,2.8,1.5),.085,pan=(j%2-.5)*.5,rev=.5)
add(CL,boom(110,55,1.2,3.5),.5)
add(CL+.8,whoosh(.3,600,5000,.8),.08);add(CL+.85,tok(),.2);add(CL+1.4,bell(880,1.2,4),.07,rev=.5);add(CL+1.52,bell(1318.5,1.2,4),.07,rev=.5)
# yanki
x=tt(1.8);ir=flt(noise(1.8),5000,'low')*np.exp(-x*3.6);ir2=flt(noise(1.8),5000,'low')*np.exp(-x*3.6)
for c,r in((0,ir),(1,ir2)): L[:,c]+=fftconvolve(S,r)[:N]*.028
L*=np.interp(t,[0,.01,END-.5,END],[0,1,1,0])[:,None]
L=np.tanh(L*1.25);L*=.92/np.abs(L).max();wavfile.write(sys.argv[2],SR,(L*32767).astype(np.int16))
