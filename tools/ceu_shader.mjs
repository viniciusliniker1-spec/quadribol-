// Shader usado só na produção para assar os céus (tools/assar_ceu.mjs)
export const FS=`precision highp float;varying vec2 vU;uniform vec2 ta;uniform vec3 S,cS,cZ,cH,cHz,cN,cSo,cP,cM;uniform float cob,est,sem,luar;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p,int o){float a=.5,s=0.;for(int i=0;i<6;i++){if(i>=o)break;s+=a*n3(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}return s;}
float den(vec3 p,int o){float h=(p.y-.55)/3.1;if(h<0.||h>1.)return 0.;float r=length(p.xz);float torre=n3(vec3(p.x*.42,sem,p.z*.42));float topo=mix(.22,1.,smoothstep(.35,.8,torre));float f=smoothstep(0.,.05,h)*smoothstep(topo,topo*.35,h)*smoothstep(2.6,4.2,r);if(f<=0.)return 0.;float b=fb(vec3(p.x,p.y*1.15,p.z)*1.05+sem,o);if(o>4){float e=1.-abs(2.*n3(p*4.3+sem)-1.);e+=.5*(1.-abs(2.*n3(p*9.1+sem)-1.));e+=.25*(1.-abs(2.*n3(p*19.+sem)-1.));b-=(.95-e*.55)*.16;}else b-=.05;float m=smoothstep(.62-cob*.55,.95-cob*.45,torre*.62+n3(vec3(p.x*.9,3.,p.z*.9)+sem)*.38);return clamp((b*(.55+.75*m)*f-(.335-.05*cob))*7.5,0.,1.);}
float bol(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){float n=n3(vec3(p,sem+float(i)*3.1));s+=a*(1.-abs(2.*n-1.));p=p*2.05+vec2(3.1,1.7);a*=.48;}return s;}
vec3 ceu(vec3 d){float y=max(d.y,0.);vec3 c=mix(cH,cZ,pow(smoothstep(0.,.75,y),.62));float s=max(dot(d,S),0.);c+=cS*(pow(s,6.)*.22+pow(s,48.)*.45)*(luar>.5?.35:1.);
 float disc=luar>.5?smoothstep(.9986,.9990,s)*(1.6+.9*n3(d*26.)):smoothstep(.9992,.9997,s)*14.;c+=cS*disc;if(est>0.){vec3 g=floor(d*210.);float r=h3(g);float st=step(.9965,r)*smoothstep(.48,.05,length(fract(d*210.)-.5));c+=vec3(.85,.92,1.)*st*est*(.6+1.8*fract(r*917.))*smoothstep(0.,.25,y);float vl=fb(vec3(d.x*3.+d.y*2.,d.y*3.,d.z*3.)*1.6,5);c+=vec3(.16,.14,.32)*est*pow(vl,3.)*2.4*smoothstep(.05,.5,y);}return c;}
float mesa(float a,float k,float s){float p=a*k+s;float n=fb(vec3(cos(a)*k+s,sin(a)*k,s),4);float t=smoothstep(.44,.50,n)*.55+smoothstep(.56,.60,n)*.45;return t+.10*fb(vec3(cos(a)*k*9.,sin(a)*k*9.,s),3);}
vec3 cor(vec3 d){vec3 c;float s=max(dot(d,S),0.);
 c=ceu(vec3(d.x,max(d.y,.0),d.z));
 if(d.y>.02){ // cúmulos em torres ao redor do horizonte
  float t0=max(.55/d.y,3.),t1=min(3.65/d.y,13.);float T=1.;vec3 L=vec3(0.);const int N=110;float st=max(t1-t0,0.)/float(N);float t=t0+st*h1(gl_FragCoord.xy*.37+sem)*.6;vec3 hz=ceu(vec3(d.x,.04,d.z));
  for(int i=0;i<N;i++){if(T<.03||st<=0.)break;vec3 p=d*t;float q=den(p,5);if(q>.01){float l=0.;for(int j=1;j<4;j++)l+=den(p+S*float(j)*.16,4);float b=exp(-l*1.05);float al1=smoothstep(.55,2.4,p.y);vec3 k=mix(cSo,cN,clamp(b*.95+al1*.18,0.,1.))*(.62+.62*b)+cS*b*(.10+.8*pow(s,10.));float al=1.-exp(-q*st*11.);float f=smoothstep(15.,4.,t);L+=T*al*mix(hz,k,.25+.75*f);T*=1.-al;}t+=st;}
  c=c*T+L;}
 float a=atan(d.x,d.z);
 // chapadas em quatro camadas
 for(int i=0;i<4;i++){float fi=float(i);float k=1.3+fi*.55;float h=(.040+.036*fi*.55)*(1.-.0*fi);float m=mesa(a,k,fi*7.3+sem)*(.20-.022*fi)-.052-.004*fi;float e=d.y+.012;if(e<m){float base=smoothstep(m,m-.07,e);float est2=.5+.5*sin(e*620.+fb(vec3(a*30.,e*40.,fi),3)*9.);float ver=smoothstep(.0,.012,m-e);float luz=.55+.75*fb(vec3(a*70.,e*26.,fi*3.),4)+.25*dot(normalize(vec3(sin(a+ (fb(vec3(a*22.,0.,fi),2)-.5)*1.6),.2,cos(a))),S);vec3 r=mix(cM,mix(cP*.72,cP*1.12,est2),ver*smoothstep(.95,.2,base));r*=luz;float qd=smoothstep(.996,.999,fb(vec3(a*42.+fi*9.,3.,1.),1)+.0)*ver;r=mix(r,vec3(.95,.97,1.),qd*.8);float nev=mix(.80,.16,fi/3.);r=mix(r,cHz,nev);r=mix(r,cHz*1.03,smoothstep(.02,-.035,d.y));r+=cS*pow(s,5.)*.10;c=r;}}
 if(d.y<.02){ // mar de nuvens em relevo
  float t=.62/max(-d.y,.012),st=t*.010;float hit=0.;vec3 p;for(int i=0;i<90;i++){p=d*t;float h=-1.+.42*bol(p.xz*.55);if(p.y<h){hit=1.;break;}t+=st+.008;}
  if(hit>.5){vec2 e=vec2(.09,0.);float h0=bol(p.xz*.55),hx=bol((p.xz+e.xy)*.55),hz2=bol((p.xz+e.yx)*.55);vec3 n=normalize(vec3((h0-hx)*.42/.09,1.,(h0-hz2)*.42/.09));float l=clamp(dot(n,S)*.75+.30,0.,1.);float cav=smoothstep(.35,.85,h0);vec3 k=mix(cSo,cN,clamp(l*.8+cav*.38,0.,1.))*(.70+.42*l)+cS*.12*l*cav;float f=smoothstep(34.,5.,t);k=mix(cHz,k,f);c=mix(c,k,smoothstep(.012,-.03,d.y));}
  else c=mix(c,cHz,smoothstep(.0,-.03,d.y));}
 return c;}
void main(){vec3 o=vec3(0.);for(int i=0;i<2;i++)for(int j=0;j<2;j++){vec2 u=vU+(vec2(float(i),float(j))-.5)*.5/ta;float a=(u.x-.5)*6.2831853,e=(u.y-.5)*3.14159265;o+=cor(vec3(sin(a)*cos(e),sin(e),cos(a)*cos(e)));}o*=.25;o=pow(clamp(o/6.,0.,1.),vec3(1./2.4));o+=(h1(gl_FragCoord.xy)-.5)/255.;gl_FragColor=vec4(o,1.);}`;
