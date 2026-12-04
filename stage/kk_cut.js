/* 자동 생성(stage_build.py) — 앱 콩콩도구상자_v2.html 의 그림 오려 내기 + 종이 찾기. 여기서 고치지 말 것 */
/* 12/4 팝업북 사진에서 종이 · 책상을 지우고 아이 그림만 — 원본 Documents\크리스마스_그림마을\cutout.js 를 그대로 복사(window.XV) */
/* 그림 사진에서 종이 배경을 지우고 그림만 잘라 내는 공용 코드 (전자칠판·태블릿 같이 씀) */
(()=>{
'use strict';
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c;};
const clamp=(v,a,b)=>v<a?a:v>b?b:v;

function dilate(m,w,h,r){
  const t=new Uint8Array(m.length),o=new Uint8Array(m.length);
  for(let y=0;y<h;y++){const row=y*w;let c=0;
    for(let x=-r;x<w;x++){const a=x+r;if(a<w&&m[row+a])c++;const z=x-r-1;if(z>=0&&m[row+z])c--;if(x>=0)t[row+x]=c>0?1:0;}}
  for(let x=0;x<w;x++){let c=0;
    for(let y=-r;y<h;y++){const a=y+r;if(a<h&&t[a*w+x])c++;const z=y-r-1;if(z>=0&&t[z*w+x])c--;if(y>=0)o[y*w+x]=c>0?1:0;}}
  return o;
}
function label(m,w,h,q){
  const lab=new Int32Array(m.length),comps=[];let id=0;
  for(let s=0;s<m.length;s++){if(!m[s]||lab[s])continue;id++;let qh=0,qt=0;q[qt++]=s;lab[s]=id;
    let area=0,x0=w,x1=0,y0=h,y1=0,edge=false;
    while(qh<qt){const i=q[qh++];area++;const x=i%w,y=(i-x)/w;
      if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;if(x===0||y===0||x===w-1||y===h-1)edge=true;
      for(let dy=-1;dy<=1;dy++){const yy=y+dy;if(yy<0||yy>=h)continue;
        for(let dx=-1;dx<=1;dx++){const xx=x+dx;if(xx<0||xx>=w)continue;const j=yy*w+xx;if(m[j]&&!lab[j]){lab[j]=id;q[qt++]=j;}}}}
    comps.push({id,area,x0,x1,y0,y1,edge});}
  return{lab,comps};
}
function extract(src,sens,keepBorder,keepAll){   /* 12/4 앱: keepAll = 팝업 판 전부(가장자리 · 여러 덩어리 다 남김) */
  const sc=Math.min(1,720/Math.max(src.width,src.height));
  const w=Math.max(8,Math.round(src.width*sc)),h=Math.max(8,Math.round(src.height*sc)),N=w*h;
  const wc=mk(w,h),wx=wc.getContext('2d',{willReadFrequently:true});wx.drawImage(src,0,0,w,h);
  const d=wx.getImageData(0,0,w,h).data;
  const L=new Uint8Array(N),C=new Uint8Array(N),h0=new Uint32Array(256);
  for(let i=0,p=0;i<N;i++,p+=4){const r=d[p],g=d[p+1],b=d[p+2],l=(r*77+g*150+b*29)>>8;L[i]=l;C[i]=Math.max(r,g,b)-Math.min(r,g,b);h0[l]++;}
  const topThr=(hist,cnt,frac)=>{let cum=0,k=255;for(;k>0;k--){cum+=hist[k];if(cum>=cnt*frac)break;}return k;};
  // 종이 색 (전체 밝은 쪽 25%)
  const tg=topThr(h0,N,.25);let sr=0,sg=0,sb=0,sn=0;
  for(let i=0,p=0;i<N;i++,p+=4)if(L[i]>=tg){sr+=d[p];sg+=d[p+1];sb+=d[p+2];sn++;}
  const P0=[sr/sn,sg/sn,sb/sn],P0L=(P0[0]*77+P0[1]*150+P0[2]*29)/256,P0C=Math.max(...P0)-Math.min(...P0);
  // 칸마다 종이 색 (그림자·조명 차이)
  const B=Math.max(8,Math.round(Math.max(w,h)/24)),gw=Math.ceil(w/B),gh=Math.ceil(h/B),G=gw*gh;
  const bR=new Float32Array(G),bG=new Float32Array(G),bB=new Float32Array(G),ok=new Uint8Array(G),hist=new Uint32Array(256);
  for(let by=0;by<gh;by++)for(let bx=0;bx<gw;bx++){
    hist.fill(0);const x0=bx*B,y0=by*B,x1=Math.min(w,x0+B),y1=Math.min(h,y0+B);let cnt=0;
    for(let y=y0;y<y1;y++)for(let i=y*w+x0,e=y*w+x1;i<e;i++){hist[L[i]]++;cnt++;}
    const t=topThr(hist,cnt,.3);let r=0,g=0,b=0,n=0;
    for(let y=y0;y<y1;y++)for(let i=y*w+x0,e=y*w+x1;i<e;i++)if(L[i]>=t){const p=i*4;r+=d[p];g+=d[p+1];b+=d[p+2];n++;}
    const k=by*gw+bx;r/=n;g/=n;b/=n;bR[k]=r;bG[k]=g;bB[k]=b;
    const l=(r*77+g*150+b*29)/256,c=Math.max(r,g,b)-Math.min(r,g,b);
    ok[k]=(l>=P0L*.72&&c<=P0C+30)?1:0;
  }
  for(let pass=0;pass<gw+gh;pass++){let changed=0;const nx=ok.slice();
    for(let by=0;by<gh;by++)for(let bx=0;bx<gw;bx++){const k=by*gw+bx;if(ok[k])continue;let r=0,g=0,b=0,n=0;
      for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const yy=by+dy,xx=bx+dx;if(yy<0||yy>=gh||xx<0||xx>=gw)continue;const j=yy*gw+xx;if(ok[j]){r+=bR[j];g+=bG[j];b+=bB[j];n++;}}
      if(n){bR[k]=r/n;bG[k]=g/n;bB[k]=b/n;nx[k]=1;changed++;}}
    ok.set(nx);if(!changed)break;}
  for(let k=0;k<G;k++)if(!ok[k]){bR[k]=P0[0];bG[k]=P0[1];bB[k]=P0[2];}
  const QR=new Uint8Array(N),QG=new Uint8Array(N),QB=new Uint8Array(N),QL=new Uint8Array(N),QC=new Uint8Array(N);
  const ax=new Int32Array(w),bx_=new Int32Array(w),wx_=new Float32Array(w);
  for(let x=0;x<w;x++){const f=(x+.5)/B-.5;const a=clamp(Math.floor(f),0,gw-1);ax[x]=a;bx_[x]=Math.min(gw-1,a+1);wx_[x]=clamp(f-a,0,1);}
  for(let y=0;y<h;y++){const f=(y+.5)/B-.5,a=clamp(Math.floor(f),0,gh-1),b=Math.min(gh-1,a+1),wy=clamp(f-a,0,1);
    for(let x=0;x<w;x++){const k00=a*gw+ax[x],k01=a*gw+bx_[x],k10=b*gw+ax[x],k11=b*gw+bx_[x],u=wx_[x],i=y*w+x;
      const lr=(A)=>(A[k00]*(1-u)+A[k01]*u)*(1-wy)+(A[k10]*(1-u)+A[k11]*u)*wy;
      const r=lr(bR),g=lr(bG),bb=lr(bB);QR[i]=r;QG[i]=g;QB[i]=bb;QL[i]=(r*77+g*150+bb*29)>>8;QC[i]=Math.max(r,g,bb)-Math.min(r,g,bb);}}
  // 선 찾기
  const tL=70-50*sens,tC=(70-45*sens)*(keepAll?.6:1),ink=new Uint8Array(N);   /* 12/4 팝업: 옅은 색도 그림으로 */
  for(let i=0;i<N;i++)if(QL[i]-L[i]>tL||C[i]-QC[i]>tC)ink[i]=1;
  const r=Math.max(2,Math.round(Math.max(w,h)/240)),q=new Int32Array(N);
  const R=keepAll?Math.max(r,Math.round(Math.max(w,h)/80)):r,dil=dilate(ink,w,h,R);   /* 12/4 팝업: 옅게 칠한 빗금 사이 빈틈을 메워 한 덩어리로(얼룩덜룩 방지) */
  // 사진 가장자리에 닿은 얼룩(책상·종이 끝)과 도안의 테두리 상자 빼기
  {const{lab:dl,comps:dc}=label(dil,w,h,q);
    const isFrame=c=>{const bw=c.x1-c.x0+1,bh=c.y1-c.y0+1;if(bw<w*.45||bh<h*.45||c.area>bw*bh*.25)return false;
      const ex=Math.max(4,Math.round(bw*.06)),ey=Math.max(4,Math.round(bh*.06));
      const side=(horiz,a,b)=>{let hit=0,n=0;
        if(horiz){for(let x=c.x0;x<=c.x1;x+=2){n++;for(let y=a;y<=b;y++)if(dl[y*w+x]===c.id){hit++;break;}}}
        else{for(let y=c.y0;y<=c.y1;y+=2){n++;for(let x=a;x<=b;x++)if(dl[y*w+x]===c.id){hit++;break;}}}
        return hit/n;};
      return side(true,c.y0,c.y0+ey)>.6&&side(true,c.y1-ey,c.y1)>.6&&side(false,c.x0,c.x0+ex)>.6&&side(false,c.x1-ex,c.x1)>.6;};
    const drop=new Uint8Array(dc.length+1);
    for(const c of dc)if((!keepBorder&&c.edge)||isFrame(c))drop[c.id]=1;
    for(let i=0;i<N;i++)if(drop[dl[i]]){dil[i]=0;ink[i]=0;}}
  // 바깥(배경) 채우기
  const out=new Uint8Array(N);let qh=0,qt=0;
  const seed=i=>{if(!dil[i]&&!out[i]){out[i]=1;q[qt++]=i;}};
  for(let x=0;x<w;x++){seed(x);seed((h-1)*w+x);}for(let y=0;y<h;y++){seed(y*w);seed(y*w+w-1);}
  while(qh<qt){const i=q[qh++],x=i%w;
    if(x>0)seed(i-1);if(x<w-1)seed(i+1);if(i>=w)seed(i-w);if(i<N-w)seed(i+w);}
  const outD=dilate(out,w,h,R),fg=new Uint8Array(N);
  for(let i=0;i<N;i++)if(ink[i]||!outD[i])fg[i]=1;
  const{lab:fl,comps:fc}=label(fg,w,h,q);
  const minA=Math.max(30,N*.0004);let kept=fc.filter(c=>c.area>=minA);
  if(!kept.length){
    if(!keepBorder)return extract(src,sens,true,keepAll);
    if(!fc.length)return null;kept=[fc.reduce((a,b)=>a.area>b.area?a:b)];
  }
  // 가장 큰 그림과 그 곁에 있는 조각만 (도안 위 글씨·QR 코드 빼기)
  if(kept.length>1&&!keepAll){const big=kept.reduce((a,b)=>a.area>b.area?a:b),mx=w*.06,my=h*.06;
    kept=kept.filter(c=>c===big||(c.area>=big.area*.01&&c.x1>=big.x0-mx&&c.x0<=big.x1+mx&&c.y1>=big.y0-my&&c.y0<=big.y1+my));}
  const keep=new Uint8Array(fc.length+1);let X0=w,X1=0,Y0=h,Y1=0,area=0;
  for(const c of kept){keep[c.id]=1;area+=c.area;X0=Math.min(X0,c.x0);X1=Math.max(X1,c.x1);Y0=Math.min(Y0,c.y0);Y1=Math.max(Y1,c.y1);}
  const pad=3;X0=Math.max(0,X0-pad);Y0=Math.max(0,Y0-pad);X1=Math.min(w-1,X1+pad);Y1=Math.min(h-1,Y1+pad);
  const cw=X1-X0+1,ch=Y1-Y0+1,oc=mk(cw,ch),ox=oc.getContext('2d'),od=ox.createImageData(cw,ch),o=od.data;
  const K=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&keep[fl[y*w+x]];
  for(let y=Y0;y<=Y1;y++)for(let x=X0;x<=X1;x++){const i=y*w+x;if(!keep[fl[i]])continue;const p=i*4;
    let rr,gg,bb;if(keepAll){const k=Math.min(1.6,255/Math.max(120,QL[i]));rr=d[p]*k;gg=d[p+1]*k;bb=d[p+2]*k}   /* 12/4 팝업: 밝기만 고르게 · 칠한 색은 그대로 */
    else{rr=d[p]*255/Math.max(60,QR[i]);gg=d[p+1]*255/Math.max(60,QG[i]);bb=d[p+2]*255/Math.max(60,QB[i])}
    const m=(rr+gg+bb)/3,sat=keepAll?1.45:1.25;rr=m+(rr-m)*sat;gg=m+(gg-m)*sat;bb=m+(bb-m)*sat;
    const t=((y-Y0)*cw+(x-X0))*4;o[t]=clamp(rr,0,255);o[t+1]=clamp(gg,0,255);o[t+2]=clamp(bb,0,255);
    o[t+3]=(K(x-1,y)&&K(x+1,y)&&K(x,y-1)&&K(x,y+1))?255:200;}
  ox.putImageData(od,0,0);
  let cut=oc;const mxd=Math.max(cw,ch);
  if(mxd>480){const s=480/mxd;cut=mk(cw*s,ch*s);const cx=cut.getContext('2d');cx.imageSmoothingQuality='high';cx.drawImage(oc,0,0,cut.width,cut.height);}
  return{cut,coverage:area/N};
}
function makeSticker(cut){
  const pad=Math.max(3,Math.round(Math.max(cut.width,cut.height)*.022)),s=mk(cut.width+pad*2+4,cut.height+pad*2+4),g=s.getContext('2d');
  const sil=(col)=>{const t=mk(cut.width,cut.height),tg=t.getContext('2d');tg.drawImage(cut,0,0);tg.globalCompositeOperation='source-in';tg.fillStyle=col;tg.fillRect(0,0,t.width,t.height);return t;};
  const dark=sil('rgba(20,40,90,.45)'),white=sil('#fff'),o=pad+2;
  for(let i=0;i<16;i++){const a=i/16*Math.PI*2;g.drawImage(dark,o+Math.cos(a)*(pad+1.5),o+Math.sin(a)*(pad+1.5)+1);}
  for(let i=0;i<16;i++){const a=i/16*Math.PI*2;g.drawImage(white,o+Math.cos(a)*pad,o+Math.sin(a)*pad);}
  g.drawImage(cut,o,o);return s;
}
function rotateCanvas(src,q){if(!q)return src;const sw=q%2,c=mk(sw?src.height:src.width,sw?src.width:src.height),g=c.getContext('2d');
  g.translate(c.width/2,c.height/2);g.rotate(q*Math.PI/2);g.drawImage(src,-src.width/2,-src.height/2);return c;}
function loadImg(src){return new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=src;});}
async function fileToCanvas(file,max){const url=URL.createObjectURL(file);
  try{const img=await loadImg(url);const s=Math.min(1,(max||1800)/Math.max(img.naturalWidth,img.naturalHeight));
    const c=mk(img.naturalWidth*s,img.naturalHeight*s);c.getContext('2d').drawImage(img,0,0,c.width,c.height);return c;}
  finally{URL.revokeObjectURL(url);}}
/* 전자칠판 미리보기와 태블릿 미리보기에 같이 쓰는 그림판 */
function paintPreview(pv,cut){
  const g=pv.getContext('2d'),gr=g.createLinearGradient(0,0,0,pv.height);
  gr.addColorStop(0,'#1b3572');gr.addColorStop(.7,'#6f90cc');gr.addColorStop(.7,'#eef4ff');gr.addColorStop(1,'#d3e0f3');
  g.fillStyle=gr;g.fillRect(0,0,pv.width,pv.height);if(!cut)return;
  const st=makeSticker(cut),s=Math.min(pv.width*.85/st.width,pv.height*.85/st.height);
  g.drawImage(st,(pv.width-st.width*s)/2,(pv.height-st.height*s)/2,st.width*s,st.height*s);
}
const MOTIONS={walk:'🚶 걷기',hop:'🐇 깡충',fly:'🕊 날기',sled:'🛷 썰매',dance:'💃 춤'};
const NTFY='https://ntfy.sh',topicOf=code=>'xmas-village-'+code;
window.XV={mk,clamp,extract,makeSticker,rotateCanvas,loadImg,fileToCanvas,paintPreview,MOTIONS,NTFY,topicOf};
})();
function pageCrop(c){const sc=Math.min(1,320/Math.max(c.width,c.height)),w=Math.max(8,Math.round(c.width*sc)),h=Math.max(8,Math.round(c.height*sc)),N=w*h;
 const t=document.createElement('canvas');t.width=w;t.height=h;const g=t.getContext('2d',{willReadFrequently:true});g.drawImage(c,0,0,w,h);const d=g.getImageData(0,0,w,h).data;
 const L=new Uint8Array(N),C=new Uint8Array(N),hs=new Uint32Array(256);for(let i=0,p=0;i<N;i++,p+=4){const r=d[p],gg=d[p+1],b=d[p+2];L[i]=(r*77+gg*150+b*29)>>8;C[i]=Math.max(r,gg,b)-Math.min(r,gg,b);hs[L[i]]++}
 let cum=0,k=255;for(;k>0;k--){cum+=hs[k];if(cum>=N*.2)break}const thr=k-45;
 let m=new Uint8Array(N);for(let i=0;i<N;i++)m[i]=L[i]>=thr&&C[i]<70?1:0;
 const r=3,o=new Uint8Array(N);for(let y=0;y<h;y++)for(let x=0;x<w;x++){if(!m[y*w+x])continue;for(let dy=-r;dy<=r;dy++){const yy=y+dy;if(yy<0||yy>=h)continue;for(let dx=-r;dx<=r;dx++){const xx=x+dx;if(xx>=0&&xx<w)o[yy*w+xx]=1}}}
 const seen=new Uint8Array(N),q=new Int32Array(N);let best=null;
 for(let s0=0;s0<N;s0++){if(!o[s0]||seen[s0])continue;let qh=0,qt=0,a=0,x0=w,x1=0,y0=h,y1=0;q[qt++]=s0;seen[s0]=1;
  while(qh<qt){const i=q[qh++],x=i%w,y=(i-x)/w;a++;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
   for(const j of [i-1,i+1,i-w,i+w]){if(j<0||j>=N||seen[j]||!o[j])continue;if((j===i-1&&x===0)||(j===i+1&&x===w-1))continue;seen[j]=1;q[qt++]=j}}
  if(!best||a>best.a)best={a,x0,x1,y0,y1}}
 if(!best||(best.x1-best.x0)*(best.y1-best.y0)<N*.15)return c;
 const bw=best.x1-best.x0,bh=best.y1-best.y0,ix=bw*.035,X=(best.x0+ix)/sc,Y=(best.y0+bh*.05)/sc,W=(bw-2*ix)/sc,H=bh*(1-.05-.09)/sc;   // 위 제목 5% · 아래 안내 글과 무늬 9% 빼기
 const out=document.createElement('canvas');out.width=Math.round(W);out.height=Math.round(H);out.getContext('2d').drawImage(c,X,Y,W,H,0,0,out.width,out.height);return out}
window.KKST={NTFY:'https://ntfy.sh',topicOf:c=>'kk-popup-'+c,pageCrop};
