// Yazilar ve grafikler (bulmacaya gore uyarlanir). Zamanlama prep.py'den gelir.
(()=>{const P=window.PUZZLE,T=window.T=P.T;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ss=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
const F=T.fin,CL=T.close,ST=T.stop,TH=ST-T.quiz,FLAT=P.style==='2.5d';
window.dimAt=t=>.34*ss(CL-.15,CL+.35,t);
const Y='#ffd21c',Wh='#ffffff';
const back=(k)=>{const c=1.9;k=clamp(k)-1;return 1+(c+1)*k*k*k+c*k*k;};
// buyuyerek gelen yazi
function pop(x,txt,cx,cy,size,col,t,t0,t1=99,o={}){if(t<t0||t>t1+.18)return;const k=clamp((t-t0)/(o.d||.28)),out=clamp((t-t1)/.18);const sc=(.25+.75*back(k))*(1+out*.25)*(1+(o.drift??.012)*(t-t0));
 x.save();x.globalAlpha=clamp(k*3)*(1-out);x.translate(cx,cy);x.scale(sc,sc);x.font=`${size}px Anton`;x.textAlign='center';x.textBaseline='alphabetic';x.lineJoin='round';
 const mw=o.mw||960,w=x.measureText(txt).width;if(w>mw)x.scale(mw/w,mw/w);
 x.shadowColor='rgba(0,0,0,.75)';x.shadowBlur=size*.16;x.shadowOffsetY=size*.06*sc;x.strokeStyle='#070b1c';x.lineWidth=size*.13;x.strokeText(txt,0,0);x.shadowColor='transparent';x.fillStyle=col;x.fillText(txt,0,0);x.restore();}
function parts(x,ps,cx,size,gap,mw=960){const W=s=>{x.font=`${s}px Anton`;return ps.map(p=>x.measureText(p).width);};let w=W(size),tot=w.reduce((a,b)=>a+b,0)+gap*(ps.length-1);if(tot>mw){size*=mw/tot;gap*=mw/tot;w=W(size);tot=mw;}let L=cx-tot/2;return{size,c:ps.map((p,i)=>{const c=L+w[i]/2;L+=w[i]+gap;return c;})};}
function pill(x,cx,cy,w,h,a,fill='rgba(7,12,32,.78)',st='rgba(255,196,64,.9)'){x.save();x.globalAlpha=a;x.beginPath();x.roundRect(cx-w/2,cy-h/2,w,h,h/2);x.fillStyle=fill;x.fill();x.lineWidth=4;x.strokeStyle=st;x.stroke();x.restore();}
const turn=P.whiteToSolve?'beyazda':'siyahta',opp=P.whiteToSolve?'SİYAH':'BEYAZ',nN=P.n;
window.overlay=(x,t)=>{
 // 2.5D: yazi arkasindaki taslari karart
 if(FLAT){const sh=(y,h,al)=>{if(al<=0)return;const g=x.createLinearGradient(0,0,0,y+h);g.addColorStop(0,'rgba(5,10,32,.94)');g.addColorStop(y/(y+h),'rgba(5,10,32,.86)');g.addColorStop(1,'rgba(5,10,32,0)');x.globalAlpha=al;x.fillStyle=g;x.fillRect(0,0,1080,y+h);x.globalAlpha=1;};
  if(t<2.6)sh(P.mate?790:825,130,1-ss(1.95,2.5,t));else if(t>ST+.9)sh(515,130,ss(ST+.9,ST+1.6,t));}
 // 1 - kanca
 if(P.mate){pop(x,'BU ŞAHIN',540,345,150,Wh,t,.10,1.95);pop(x,`${nN} HAMLESİ`,540,610,205,Y,t,.38,1.95);pop(x,'KALDI',540,795,170,Wh,t,.72,1.95);}
 else{pop(x,'BU HAMLEYİ',540,335,165,Wh,t,.10,1.95);pop(x,'GÖREBİLİR',540,625,205,Y,t,.38,1.95);pop(x,'MİSİN?',540,835,170,Wh,t,.72,1.95);}
 // 2 - rakip hamlesi
 pop(x,`${opp} OYNADI`,540,FLAT?235:300,74,Wh,t,2.75,3.85);pop(x,P.moves[0].san,540,FLAT?390:455,140,'#7cc4ff',t,3.2,3.85);
 // 3 - soru
 pop(x,P.mate?`${nN} HAMLEDE MAT`:'KAZANDIRAN HAMLEYİ BUL',540,FLAT?292:345,FLAT?156:168,Y,t,4.05,ST,{drift:.002});
 pop(x,`Sıra ${turn}. Bulabilir misin?`,540,FLAT?386:452,FLAT?66:72,Wh,t,4.45,ST,{drift:.002});
 if(t>4.6&&t<ST+.25){const a=ss(4.6,4.9,t)*(1-ss(ST,ST+.2,t)),left=clamp(ST-t,0,TH),n=Math.ceil(left-1e-6),hot=left<=3,cx=720,cy=FLAT?1600:1575,r=98,col=hot?'#ff2d3f':Y,pu=1+(hot?.13:.05)*Math.exp(-((n-left))*7);
  x.save();x.globalAlpha=a;x.translate(cx,cy);x.scale(pu*(FLAT?.92:1),pu*(FLAT?.92:1));x.beginPath();x.arc(0,0,r+16,0,7);x.fillStyle='rgba(7,12,32,.82)';x.fill();x.lineWidth=20;x.strokeStyle='rgba(255,255,255,.16)';x.beginPath();x.arc(0,0,r,0,7);x.stroke();
  x.lineCap='round';x.strokeStyle=col;x.shadowColor=col;x.shadowBlur=26;if(left>.01){x.beginPath();x.arc(0,0,r,-Math.PI/2,-Math.PI/2+Math.PI*2*left/TH);x.stroke();}x.shadowBlur=0;
  x.font='118px Anton';x.textAlign='center';x.textBaseline='alphabetic';x.fillStyle=hot?col:'#fff';x.fillText(String(n),0,44);x.restore();
  pill(x,385,cy,330,158,a);x.save();x.globalAlpha=a;x.textAlign='center';x.font='40px Anton';x.letterSpacing='3px';x.fillStyle='#cfd8f5';x.fillText('ZORLUK',386,cy-24);x.letterSpacing='0px';x.font='82px Anton';x.fillStyle=Y;x.fillText(P.rating,385,cy+56);x.restore();}
 // 4 - cozum: her cift (cozum hamlesi + cevap) ayri satir
 pop(x,'SÜRE DOLDU!',540,400,150,'#ff3b4c',t,ST+.12,ST+.95);
 const s=P.moves,L=s.length;
 if(L>2){pop(x,'ÇÖZÜM',540,300,66,Wh,t,ST+1.05,F-.1,{drift:0});
  for(let k=1;k<nN;k++){const i=2*k-1,a=`${k}. ${s[i].san}`,b=s[i+1].san,o=parts(x,[a,b],540,170,46),off=k<nN-1?T.moves[i+2][1]-.22:F-.1;
   pop(x,a,o.c[0],490,o.size,Y,t,T.moves[i][1]-.03,off,{drift:0});pop(x,b,o.c[1],490,o.size,Wh,t,T.moves[i+1][1]-.05,off,{drift:0});}}
 // 5 - final
 pop(x,'VE SON',540,360,130,Wh,t,F,F+.98);pop(x,'DARBE',540,560,215,Y,t,F+.22,F+.98);
 pop(x,`${nN}. ${s[L-1].san}`,540,470,230,Y,t,T.hit+.05,T.hit+.85,{d:.2});
 // 6 - kapanis
 const cs=CL+.45;if(t>cs){const g=x.createLinearGradient(0,1080,0,1500);g.addColorStop(0,'rgba(4,8,26,0)');g.addColorStop(1,'rgba(4,8,26,.86)');x.globalAlpha=ss(cs,cs+.5,t);x.fillStyle=g;x.fillRect(0,1080,1080,840);x.globalAlpha=1;}
 pop(x,P.head,540,470,250,Y,t,CL,99,{drift:.006,mw:920});
 pop(x,'KAÇ SANİYEDE BULDUN?',540,1375,112,Wh,t,CL+.8,99,{drift:.004,mw:930});
 const b=CL+1.4;if(t>b){const a=ss(b,b+.2,t),p=1+.025*Math.sin((t-b)*7);x.save();x.translate(540,1510);x.scale(p,p);x.translate(-540,-1510);pill(x,540,1510,620,128,a,'#ffd21c','#fff3b8');x.globalAlpha=a;x.font='66px Anton';x.textAlign='center';x.fillStyle='#0a1130';x.fillText('Yenisi için takip et',540,1535);x.restore();}
};
})();
