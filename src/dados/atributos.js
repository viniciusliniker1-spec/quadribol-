// Atributos, overall por posição e evolução com a idade
import {clamp} from '../util.js';
export const ATR=['vel','man','arr','pas','def','rea','fol'];
export const NOME={vel:'Velocidade',man:'Manobra',arr:'Arremesso',pas:'Passe',def:'Defesa',rea:'Reflexo',fol:'Fôlego'};
export const CURTO={vel:'VEL',man:'MAN',arr:'ARR',pas:'PAS',def:'DEF',rea:'REF',fol:'FÔL'};
export const PESO={ala:{vel:.18,man:.18,arr:.26,pas:.17,def:.06,rea:.07,fol:.08},raio:{vel:.12,man:.14,arr:.20,pas:.10,def:.22,rea:.12,fol:.10},cacador:{vel:.28,man:.26,arr:.05,pas:.05,def:.06,rea:.20,fol:.10},guardiao:{vel:.08,man:.12,arr:.02,pas:.12,def:.32,rea:.28,fol:.06}};
export function overall(at,pos){const p=PESO[pos]||PESO.ala;let s=0;for(const k of ATR)s+=(at[k]||50)*p[k];return Math.round(clamp(s,1,99));}
// distribui atributos em volta de um overall alvo
export function gerar(ovr,pos,r){const p=PESO[pos],a={};for(const k of ATR){const imp=(p[k]-1/7)*34;a[k]=clamp(ovr+imp+r.gauss()*4,30,99);}for(let i=0;i<5;i++){const d=ovr-ATR.reduce((s,k)=>s+a[k]*p[k],0);for(const k of ATR)a[k]=clamp(a[k]+d,25,99);}for(const k of ATR)a[k]=Math.round(a[k]);return a;}
// quanto o corpo ajuda ou cobra em cada idade (por temporada)
export function curva(idade){if(idade<14)return 1.15;if(idade<18)return 1.3;if(idade<22)return 1.15;if(idade<26)return .7;if(idade<30)return .32;if(idade<32)return .08;if(idade<34)return-.35;if(idade<36)return-.75;if(idade<38)return-1.2;return-1.7;}
