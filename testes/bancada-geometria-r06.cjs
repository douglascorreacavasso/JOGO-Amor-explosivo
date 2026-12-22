'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const bridge=read('_test.js').split('// ---- carrega game.js expondo os internos ----')[0];
const stub=bridge.replace(/^.*const fs = require\('fs'\);\s*/m,'');
const box={console,require,process};box.global=box;
vm.runInNewContext(stub,box);
const physical=read('game.js').replace(/\}\)\(\);\s*$/, '; globalThis.__GEOM={buildLevel,computeReachable,get platforms(){return platforms;},get jump(){return JUMP_Hc;},setSeed(v){runSeed=v}};})();');
vm.runInNewContext(read('grafo_experiencia.js'),box);vm.runInNewContext(physical,box);
const h=box.__GEOM,G=box.AE_GRAFO;
const {Replay,mapa,ordemNativa}=require('../aprendizado/dica-geometrica.cjs');
const lab=new Replay({optIn:true,grafo:G}), defaultOff=new Replay();
const train=[6,7,9,11,12,13,16,18,20,22,24,26],hold=[31,32,33,35,36,38,40,42,44,46,48,50];
const seedsTreino=[107,731],seedsReserva=[2027,2903];
const results=[], baseline={passos:0,consultas:0}, learned={passos:0,consultas:0};
let obs=0,abstencoes=0, semAlvo=0,elegiveis=0;
function nativeMap(level,seed){
 h.setSeed(seed);h.buildLevel(level);const reach=h.computeReachable();
 assert(reach.length===h.platforms.length&&reach.some(Boolean));
 const g=mapa(h.platforms,h.jump,reach);
 const available=g.order.filter(i=>g.d.get(i).length>1&&(g.depth.get(i)??0)>0);
 return {g,available,reach};
}
for(const level of train)for(const seed of seedsTreino){
 const {g,available}=nativeMap(level,seed);
 available.slice(-6).forEach((i,k)=>{obs+=lab.gravar(g,i,'virtual-'+level+'-'+seed+'-'+k);});
}
const gate=JSON.stringify(lab.resumo()),g0=G.resumo(), exported=G.exportar(false);
assert(Object.keys(lab.resumo()).length>0&&g0.arestas>0&&g0.episodios_novos>0);
assert(exported.episodios.every(e=>e.origem==='simulacao_propria'));
for(const level of hold)for(const seed of seedsReserva){
 assert(!train.includes(level)&&!seedsTreino.includes(seed));
 const {g,available,reach}=nativeMap(level,seed);
 const inspected=available.slice(-6).map((start)=>{
  const before=JSON.stringify(g.ps),ref=ordemNativa(g,start),index=ref.findIndex(j=>g.depth.has(j)&&g.depth.get(j)===g.depth.get(start)-1);
  assert(index>=0&&reach[ref[index]]);
  const t=lab.sugerir(g,start);assert.equal(defaultOff.sugerir(g,start).status,'abster');
  if(t.status==='abster')abstencoes++;
  const j=t.status==='abster'?ref[index]:t.indice;
  const custo=t.status==='abster'?index+1:t.consultas;
  assert.equal(JSON.stringify(g.ps),before);assert(reach[j]);assert.equal(g.depth.get(j),g.depth.get(start)-1);assert(g.d.get(start).includes(j));
  elegiveis++;baseline.consultas+=index+1;learned.consultas+=custo;baseline.passos+=g.depth.get(start);learned.passos+=1+g.depth.get(j);
  return {status:t.status,baseline:index+1,candidato:custo,passos:g.depth.get(start)};
 });
 if(!inspected.length)semAlvo++;
 results.push({level,seed,plataformas:reach.length,inspected});
}
assert(elegiveis>0&&baseline.passos===learned.passos);
assert.equal(JSON.stringify(lab.resumo()),gate);assert.deepEqual(G.resumo(),g0);
const noMove=mapa([{x:0,y:100,w:100,solid:true,band:0},{x:0,y:50,w:100,solid:true,band:1,mv:{}}],130,[true,true]);
assert.equal(lab.sugerir(noMove,0).status,'abster');
console.log(JSON.stringify({schema:'amor-explosivo-r06-dica-geometrica/1',train,hold,seedsTreino,seedsReserva,observacoes:obs,elegiveis,semAlvo,abstencoes,baseline,candidato:learned,grafo:g0,memoria:lab.resumo(),results},null,2));
