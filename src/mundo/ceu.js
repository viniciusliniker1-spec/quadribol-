// Céu pronto (assado em tools/): textura equiretangular HDR comprimida + sol
import * as T from 'three';import {img} from '../atletas/pintura.js';
export const CLIMAS={
 manha:{nome:'Manhã dourada',sol:[-.62,.34,.55],corSol:'#ffd9a0',zen:'#2f6fc4',hor:'#ffe2bd',haze:'#f3cfae',nuv:'#fff6ea',som:'#8d9cc4',pedra:'#b8764f',mata:'#4d6b3a',cob:.50,int:3.3,amb:'#bcd4ff',chao:'#c79a72',ambI:.95,exp:1.0,estrelas:0,neb:'#f0d5bd',borda:'#ffe0b8'},
 tarde:{nome:'Tarde de céu limpo',sol:[.45,.72,.42],corSol:'#fff3df',zen:'#1d64c8',hor:'#cfe6fa',haze:'#c4dcf0',nuv:'#ffffff',som:'#93a9cc',pedra:'#c1623a',mata:'#3f7a3c',cob:.44,int:3.5,amb:'#c4dcff',chao:'#9fb27a',ambI:1.0,exp:.98,estrelas:0,neb:'#cfe2f2',borda:'#cfe4ff'},
 poente:{nome:'Pôr do sol',sol:[.72,.13,.46],corSol:'#ff9a52',zen:'#3b3f86',hor:'#ff9d5c',haze:'#f08a5e',nuv:'#ffc79a',som:'#6a4d86',pedra:'#8f4a3c',mata:'#3a4a38',cob:.55,int:3.2,amb:'#a79be0',chao:'#a86a58',ambI:.9,exp:1.04,estrelas:.15,neb:'#e59a78',borda:'#ffb37a'},
 noite:{nome:'Noite de festa',sol:[-.4,.55,-.5],corSol:'#a9c4ff',zen:'#060a24',hor:'#27346e',haze:'#1f2b5c',nuv:'#6b7bb8',som:'#141a3c',pedra:'#2c2a48',mata:'#16233a',cob:.40,int:1.7,amb:'#5d76c8',chao:'#7a4a2a',ambI:1.05,exp:1.18,estrelas:1,neb:'#1c2756',borda:'#8fb0ff'},
 neve:{nome:'Neve na serra',sol:[.55,.30,.45],corSol:'#fff0e0',zen:'#7f9cc0',hor:'#e6edf4',haze:'#dbe5ee',nuv:'#ffffff',som:'#9fb0c8',pedra:'#8d93a0',mata:'#dfe8ef',cob:.62,int:2.6,amb:'#dbe8ff',chao:'#d7dfea',ambI:1.15,exp:.98,estrelas:0,neb:'#dde7f0',borda:'#e8f2ff'},
 tormenta:{nome:'Tormenta',sol:[.3,.5,-.6],corSol:'#cdd9ec',zen:'#2a3648',hor:'#7f909f',haze:'#74858f',nuv:'#a9b6c2',som:'#2c3644',pedra:'#4c4f52',mata:'#2f4038',cob:.78,int:1.9,amb:'#9fb4cc',chao:'#5d6a62',ambI:1.15,exp:1.06,estrelas:0,neb:'#73848f',borda:'#c4d8f0'}};

export async function carregarCeu(R,id){const C=CLIMAS[id],im=await img('ceu_'+id);const t=new T.Texture(im);t.colorSpace=T.NoColorSpace;t.wrapS=T.RepeatWrapping;t.minFilter=T.LinearFilter;t.generateMipmaps=false;t.needsUpdate=true;const sol=new T.Vector3(...C.sol).normalize();
 const m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{m:{value:t},cl:{value:0}},vertexShader:'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
  fragmentShader:'varying vec3 vD;uniform sampler2D m;uniform float cl;void main(){vec3 d=normalize(vD);vec2 u=vec2(atan(d.x,d.z)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31830989+.5);vec3 c=pow(texture2D(m,u,0.).rgb,vec3(2.4))*6.;c+=cl*vec3(.55,.62,.8)*smoothstep(-.1,.4,d.y);gl_FragColor=vec4(c,1.);#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'.replace('#include <tone','\n#include <tone')});
 const g=new T.SphereGeometry(1,40,24),malha=new T.Mesh(g,m);malha.frustumCulled=false;malha.renderOrder=-10;
 const cena=new T.Scene(),c2=malha.clone();c2.material=m.clone();c2.material.uniforms.m.value=t;c2.material.vertexShader='varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';c2.scale.setScalar(50);cena.add(c2);
 const pm=new T.PMREMGenerator(R),env=pm.fromScene(cena,0,.1,100).texture;pm.dispose();c2.material.dispose();
 return{C,malha,env,sol,clarao(v){m.uniforms.cl.value=v;},descartar(){t.dispose();env.dispose();m.dispose();g.dispose();}};}
