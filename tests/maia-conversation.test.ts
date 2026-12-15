import {test} from 'node:test';
import assert from 'node:assert/strict';
import {maiaReply as turn,startMaia} from '../src/components/maiaConversation';
const start=()=>startMaia('Site Essencial / Cartão Digital');
test('entende a frase do erro como ramo, não como nome',()=>{
  const {state,reply}=turn(start(),'seria para padaria');
  assert.equal(state.sector?.name,'padaria');assert.equal(state.planId,'site-essencial');assert.equal(state.companyName,undefined);
  assert.match(reply,/é para uma padaria.*Site Essencial.*horários, endereço e principais produtos.*receber pedidos/);
  assert.equal((reply.match(/\?/g)||[]).length,1);assert.doesNotMatch(reply,/\*\*|qual é o ramo/);
});
test('identifica setores sem exigir perguntas em ordem',()=>{
  assert.equal(turn(start(),'é pra uma barbearia').state.sector?.name,'barbearia');
  assert.equal(turn(start(),'para um supermercado').state.sector?.name,'supermercado');
  const p=turn(start(),'seria para padaria');
  const again=turn(p.state,'é uma padaria');
  assert.match(again.reply,/Já entendi/);
  assert.equal(again.state.companyName,undefined);
  const uncertain=turn(start(),'seria para um negócio de montagens');
  assert.equal(uncertain.state.sector,undefined);assert.equal(uncertain.state.companyName,undefined);
  assert.match(uncertain.reply,/não identifiquei o ramo com segurança/);
});
test('retém plano, ramo e nome explícito, sem confundir objetivos de venda',()=>{
  const p=turn(start(),'seria para padaria');
  const n=turn(p.state,'O nome é Padaria Exemplo');
  assert.equal(n.state.companyName,'Padaria Exemplo');assert.equal(n.state.sector?.name,'padaria');
  assert.equal(n.state.planId,'site-essencial');
  const o=turn(n.state,'quero receber pedidos');
  assert.equal(o.state.goal,'pedidos');assert.match(o.reply,/Catálogo Digital.*WhatsApp do negócio/);
  assert.match(o.reply,/Pagamento online e estoque são à parte/);
  const a=turn(p.state,'só mostrar a padaria');
  assert.equal(a.state.goal,'apresentação');assert.match(a.reply,/página simples/);
  const c=turn(p.state,'quero receber pagamentos no site');
  assert.equal(c.state.goal,'checkout');assert.match(c.reply,/não faz parte do Site Essencial/);
});
test('perguntas em qualquer momento mantêm contexto e usam a fonte dos planos',()=>{
  const first=turn(start(),'Quanto custa o Site Essencial?');
  assert.match(first.reply,/R\$ 350/);assert.match(first.reply,/Sem mensalidade fixa/);
  const n=turn(first.state,'é pra uma barbearia');
  const f=turn(n.state,'Tem integração com estoque?');
  assert.equal(f.state.sector?.name,'barbearia');assert.equal(f.state.planId,'site-essencial');
  assert.match(f.reply,/à parte/);assert.doesNotMatch(f.reply,/R\$/);
  assert.doesNotMatch(turn(n.state,'Quanto custa integrar estoque?').reply,/R\$/);
  assert.match(turn(n.state,'Qual é o valor do domínio?').reply,/contratado à parte/);
  assert.match(turn(n.state,'Vocês integram com plataforma incomum?').reply,/Não tenho/);
});
test('serviço que não é site tem conversa adequada',()=>{
  const invite=turn(startMaia('Convite Interativo'),'é para um aniversário');
  assert.equal(invite.state.service,'invite');assert.match(invite.reply,/convite digital/);assert.doesNotMatch(invite.reply,/WhatsApp|Site Essencial/);
  const logo=turn(start(),'quero uma logomarca');
  assert.equal(logo.state.service,'logo');assert.equal(logo.state.planId,undefined);
  assert.match(logo.reply,/fachada, embalagem ou redes sociais/);
});

test('processa nome explícito e objetivo na mesma fala',()=>{
  const data=turn(start(),'O nome é Padaria Exemplo e quero receber pedidos');
  assert.equal(data.state.companyName,'Padaria Exemplo');
  assert.equal(data.state.goal,'pedidos');
});
