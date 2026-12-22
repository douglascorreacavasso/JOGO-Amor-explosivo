/* Planejamento geométrico virtual; não lê comandos, NPCs ou eventos do jogador. */
(function(root){
'use strict';
const valid=p=>p&&[p.x,p.y,p.w].every(Number.isFinite)&&p.w>0&&p.solid===true&&!p.mv&&!p.blink&&!p.caindo&&!p.crumble&&!p.coracao&&p.band!==99;
const gap=(a,b)=>Math.max(0,b.x-(a.x+a.w),a.x-(b.x+b.w));
const shape=(a,b)=>[gap(a,b)<=16?'alinha':'vao',b.w>=150?'larga':'estreita',a.y-b.y<=100?'baixa':'alta'].join('-');
const mode='ae-r06-geometria';
function mapa(ps,jump,reach){
 if(!Array.isArray(ps)||!Array.isArray(reach)||ps.length!==reach.length||ps.length>3000||!Number.isFinite(jump)||jump<=0)throw Error('Mapa virtual inválido');
 const ids=ps.flatMap((p,i)=>valid(p)&&reach[i]===true?[i]:[]),d=new Map(ids.map(i=>[i,[]]));
 const order=ids.slice().sort((a,b)=>ps[a].y-ps[b].y||a-b);
 if(!order.length)return {ps,d,depth:new Map(),order};
 const top=ps[order[0]].y, goal=ids.filter(i=>ps[i].y<=top+1);
 const depth=new Map(goal.map(i=>[i,0]));
 for(const i of order){
  const a=ps[i],links=d.get(i);
  for(const j of ids){const b=ps[j],v=a.y-b.y;
   if(v>0&&v<=jump+8&&gap(a,b)<=64)links.push(j);
  }
  const opts=links.filter(j=>depth.has(j));
  if(opts.length&&!depth.has(i))depth.set(i,Math.min(...opts.map(j=>depth.get(j)))+1);
 }
 return {ps,d,depth,order};
}
class Replay{
 #stats = new Map();#seen = new Set();
 constructor({optIn=false,grafo=null}={}){this.optIn=optIn===true;this.grafo=grafo;}
 gravar(g,orig,idMapa){
  if(!this.optIn||!this.grafo)return 0;
  if(typeof idMapa!=='string'||!/^virtual-[0-9-]{3,40}$/.test(idMapa))throw Error('ID exclusivamente virtual exigido');
  if(this.#seen.size>=256||this.#seen.has(idMapa))return 0;
  this.#seen.add(idMapa);
  let n=0;
  this.grafo.origem('simulacao_propria');
  this.grafo.inicioFase({fase:idMapa,tipo:mode,sala:'somente-geometria',modo:mode});
  for(const j of g.d.get(orig)||[]){
   const perfil=shape(g.ps[orig],g.ps[j]),ok=g.depth.has(j),p=this.#stats.get(perfil)||{n:0,ok:0};
   this.#stats.set(perfil,{n:p.n+1,ok:p.ok+Number(ok)});
   this.grafo.evento(mode,[['geometria_r06',perfil]],ok);n++;
  }
  this.grafo.fimFase('ensaio_geometrico',{opcoes:n});
  return n;
 }
 peso(k){const r=this.#stats.get(k);return r&&r.n>=4?(r.ok+1)/(r.n+2):null;}
 sugerir(g,orig){
  if(!this.optIn)return {status:'abster',motivo:'opt-in'};
  if(!this.#stats.size)return {status:'abster',motivo:'sem memória'};
  const a=g.ps[orig], opts=g.d.get(orig)||[];
  if(!valid(a)||!opts.length||!g.depth.has(orig)||g.depth.get(orig)===0)return {status:'abster',motivo:'sem rota estática certificável pelo modelo geométrico'};
  const raw=ordemNativa(g,orig);
  if(raw.length<2)return {status:'abster',motivo:'sem comparação de opções'};
  const rank=raw.map((j,i)=>({j,i,p:this.peso(shape(a,g.ps[j]))}));
  if(rank.some(k=>k.p===null))return {status:'abster',motivo:'categoria sem exemplos suficientes'};
  rank.sort((a,b)=>b.p-a.p||a.i-b.i);
  const next=rank.find(k=>g.depth.has(k.j)&&g.depth.get(k.j)===g.depth.get(orig)-1);
  if(!next)return {status:'abster',motivo:'sem avanço ótimo no modelo'};
  return {status:'sugestao_geometrica',indice:next.j,consultas:rank.indexOf(next)+1,peso:next.p};
 }
 resumo(){return Object.fromEntries([...this.#stats].map(([k,v])=>[k,{...v}]));}
}
function ordemNativa(g,orig){
 const a=g.ps[orig];
 return [...(g.d.get(orig)||[])].sort((i,j)=>gap(a,g.ps[i])-gap(a,g.ps[j])||g.ps[i].y-g.ps[j].y||i-j);
}
const api={mapa,Replay,ordemNativa};
if(typeof module==='object')module.exports=api;else root.AE_DICA_GEOMETRICA=api;
})(typeof window==='undefined'?globalThis:window);
