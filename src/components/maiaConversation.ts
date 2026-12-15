import {DEFAULT_PLANS} from '../admin/adminState';
import {answerMaiaQuestion} from './maiaFaq';
const fold=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
type Service='web'|'logo'|'invite'|'social'|'other';
type Goal='apresentação'|'pedidos'|'checkout';
type Sector={name:string;article:string;facts:string};
const sectors:Array<[RegExp,Sector]>=[
  [/\b(padaria|panificadora|confeitaria)s?\b/,{name:'padaria',article:'uma',facts:'horários, endereço e principais produtos'}],
  [/\bbarbearias?\b/,{name:'barbearia',article:'uma',facts:'serviços, horários e contato para marcar atendimento'}],
  [/\b(supermercado|mercado|mercearia)s?\b/,{name:'supermercado',article:'um',facts:'endereço, horários e principais categorias de produtos'}],
  [/\b(pizzaria|lanchonete|restaurante)s?\b/,{name:'restaurante',article:'um',facts:'horários, endereço e pratos principais'}],
  [/\bclinicas?\b|odontolog|dentista/,{name:'clínica',article:'uma',facts:'serviços, horários e contato para agendamento'}],
  [/\b(advocacia|escritorio juridico)\b/,{name:'escritório de advocacia',article:'um',facts:'áreas de atuação, localização e canais de contato'}],
  [/\b(pet shop|clinica veterinaria)\b/,{name:'pet shop',article:'um',facts:'serviços, endereço e horário de atendimento'}],
  [/\b(energia solar|instalador solar)\b/,{name:'empresa de energia solar',article:'uma',facts:'serviços, regiões atendidas e um contato para orçamento'}],
  [/\b(oficina|mecanica automotiva)s?\b/,{name:'oficina',article:'uma',facts:'serviços, localização e contato para agendamento'}],
  [/\b(roupas|vestuario|boutique)\b/,{name:'loja de roupas',article:'uma',facts:'coleções, horários e endereço'}],
];
const planPatterns:Array<[RegExp,string]>=[
  [/\b(essencial|cartao digital)\b/,'site-essencial'],
  [/\blanding( page)?\b/,'landing-page'],
  [/\b(catalogo digital|catalogo.*delivery|cardapio( digital)?)\b/,'catalogo-delivery'],
  [/\binstitucional\b/,'institucional'],
];
const planMatch=(text:string)=>planPatterns.find(([r])=>r.test(text))?.[1];
const planOf=(id?:string)=>DEFAULT_PLANS.find(p=>p.id===id);
function service(text:string):Service|undefined{
  if(planMatch(text)||/\b(site|pagina web|vitrine online|loja online|e-commerce)\b/.test(text))return 'web';
  if(/\b(logomarca|logotipo|logo|identidade visual)\b/.test(text))return 'logo';
  if(/\bconvites?\b/.test(text))return 'invite';
  if(/\b(artes?|redes sociais|posts?)\b/.test(text))return 'social';
  if(/\b(hospedagem|perfil google|google meu negocio)\b/.test(text))return 'other';
}
export type MaiaState={service?:Service;planId?:string;sector?:Sector;goal?:Goal;companyName?:string;asking?:'goal'|'name'|'sector'|'service'|'scope'};
export const startMaia=(topic=''):MaiaState=>({service:service(fold(topic)),planId:planMatch(fold(topic))});
function goalOf(text:string):Goal|undefined{
  if(/(so|apenas|somente) (apresent|mostr|divulg)|sem (receber )?pedidos|nao (quero|preciso) (de )?(receber )?pedidos/.test(text))return 'apresentação';
  if(/receber pagamentos?|pag(ar|amento) (online|no site|pela internet)|\bcheckout\b|vender direto (no site|pela internet)/.test(text))return 'checkout';
  if(/receber (os )?pedidos|fazer pedidos|com pedidos|aceitar pedidos|\b(encomendas|delivery)\b|quero pedidos/.test(text))return 'pedidos';
  if(/\b(apresentar|mostrar|divulgar)\b/.test(text))return 'apresentação';
}
function validName(value:string){
  return value.length>=2&&value.length<=75&&/^[\p{L}\p{N}][\p{L}\p{N} .&'’_-]*$/u.test(value)&&!/^(nao|sim|ainda|nao sei|talvez|seria|para |pra |quero|preciso|gostaria|custa|qual|quanto|como|onde|quando|e para|e pra)\b/.test(fold(value));
}
const planCopy:Record<string,string>={
  'site-essencial':'O Site Essencial é uma página única para apresentar o negócio, com links e botão de contato. Ele não inclui carrinho.',
  'landing-page':'A Landing Page é uma página única focada numa oferta ou campanha, com botão de contato e formulário de leads.',
  'catalogo-delivery':'O Catálogo Digital & Delivery tem carrinho que organiza os itens e envia o pedido ao WhatsApp do negócio. Não é checkout online.',
  'institucional':'O Site Institucional reúne várias páginas, como apresentação, serviços e contato. O escopo final depende da proposta.',
};
function guidance(state:MaiaState):string{
  if(state.service==='logo')return 'Podemos começar pela logomarca. Onde ela vai aparecer primeiro: fachada, embalagem ou redes sociais?';
  if(state.service==='invite')return 'Para o convite digital, o tipo do evento ajuda a definir o formato. É aniversário, casamento ou outra ocasião?';
  if(state.service==='social')return 'A ID Criações faz as artes, sem publicar nem administrar o perfil. Você quer peças para feed, Stories ou os dois?';
  if(state.service==='other')return 'Esse serviço depende do que já está configurado. O que você precisa melhorar? Não compartilhe senhas nem chaves.';
  return 'Você quer criar um site, uma logomarca, um convite ou outra coisa?';
}
const askGoal='Você quer só apresentar o negócio ou também receber pedidos?';
export function maiaReply(previous:MaiaState,raw:string):{state:MaiaState;reply:string}{
  const input=raw.trim().slice(0,800);
  const q=fold(input);
  const say=(state:MaiaState,reply:string)=>({state,reply});
  if(!input)return say(previous,'Pode me contar o que você quer criar ou fazer uma pergunta sobre os serviços.');
  if(/^(?:obrigad[oa]|valeu|pode (?:finalizar|seguir|fechar)|quero (?:seguir|enviar o pedido|encerrar|fechar|pedir um orcamento)|por hoje e so|so isso)[!. ]*$/.test(q)){
    return say(previous,'Quando estiver pronto, abra o formulário de orçamento. A equipe recebe o pedido e responde pelo e-mail que você informar. Conversar aqui não envia pedido nem gera cobrança.');
  }
  if(/^(oi|ola|bom dia|boa tarde|boa noite|opa|e ai)[!., ]*$/.test(q))return say(previous,previous.service==='web'?'Oi! Para que tipo de negócio ou projeto seria o site?':guidance(previous));
  const nameMatch=input.match(/(?:^|[.!;,]\s*)(?:(?:o )?nome(?: (?:da|do) (?:empresa|marca|negócio|site|projeto))? (?:é|eh)|(?:a|o) (?:empresa|marca|negócio) se chama|se chama)\s+[“"']?(.+?)(?=$|[.!?;,“”"']|\s+e\s+(?:quero|preciso|gostaria|é|seria|tem)\b)/i);
  const explicitName=nameMatch?.[1]?.trim();
  const named=Boolean(explicitName&&validName(explicitName));
  const topicText=named&&nameMatch?fold(input.replace(nameMatch[0],' ')).replace(/^[,“”'";.\s]+|[,“”'";.\s]+$/g,''):q;
  const sector=sectors.find(([pattern])=>pattern.test(topicText))?.[1];
  const planId=planMatch(topicText);
  const kind=service(topicText);
  const goal=goalOf(topicText);
  const question=/\?|^(quanto|qual|como|onde|quando|tem |da pra |pode |posso |voces |e possivel|queria saber|gostaria de saber)\b/.test(topicText);
  const request=/^(quero|preciso|gostaria de (criar|fazer|contratar)|tenho interesse)/.test(topicText);
  const next:MaiaState={...previous};
  if(planId){next.planId=planId;next.service='web'}
  else if(kind&&(request||!next.service)){if(kind!==next.service){next.planId=undefined;next.goal=undefined}next.service=kind}
  if(sector)next.sector=sector;
  if(goal&&!question&&(!next.service||next.service==='web')){next.goal=goal;next.service='web'}
  if(named)next.companyName=explicitName;
  else if(!question&&!sector&&!goal&&!kind&&previous.asking==='name'&&validName(input)&&!(/\b(para|pra|pedido|horario|produto|vend|gostaria|precis|quero|talvez|acho|seria|ramo)\b/.test(q)))next.companyName=input;

  if(question){
    const plan=planOf(next.planId),copy=next.planId&&planCopy[next.planId];
    const extra=/estoque|sistema de caixa|\berp\b|checkout|(?:receber|aceitar).*pagamento|pagamento (?:no site|online)|\bpix\b|cadast|dominio|adiciona|integra|logomarca|convite|arte[s]? para/.test(q);
    if(plan&&!extra&&!/quanto tempo|quanto demora/.test(q)&&/preco|valor|quanto custa|fica quanto|^quanto[? ]*$|mensalidade/.test(q))return say(next,`O valor exibido no site para ${plan.name} é ${plan.setupPrice}. ${plan.maintenancePrice.startsWith('Sem')?'Sem mensalidade fixa.':'Manutenção no site: '+plan.maintenancePrice+'.'} Itens fora do plano precisam de orçamento.`);
    if(/dominio/.test(q)&&plan)return say(next,'O domínio é contratado à parte. A hospedagem está incluída no plano. Não tenho valor confirmado para o domínio.');
    if(copy&&!extra&&/inclui|incluso|como funciona|qual a diferenca/.test(q)&&!/produtos|redes sociais/.test(q))return say(next,copy);
    if(/\b(pix|checkout|pagamento|estoque|erp)\b/.test(q))return say(next,(/pix|pagamento|checkout/.test(q)?'Pagamento direto no site precisa de avaliação à parte. Receber um pedido no WhatsApp não é o mesmo que cobrar online.':'A integração com estoque ou caixa é avaliada à parte, conforme o sistema usado.'));
    const faq=answerMaiaQuestion(input);
    return say(next,faq??'Não tenho essa informação confirmada. Posso explicar os planos que estão no site ou você pode encaminhar essa dúvida junto com a solicitação de orçamento.');
  }
  if(next.service&&next.service!=='web')return say({...next,asking:'scope'},previous.service===next.service&&previous.asking==='scope'&&!request?'Entendi o que você quer. Se estiver pronto, use o formulário para mandar o pedido. Inclua o formato que imaginou e, se tiver, o prazo desejado.':guidance(next));
  if(goal&&next.goal===goal){
    if(goal==='checkout')return say({...next,asking:'scope'},'Para cobrar direto no site, é preciso avaliar a integração. Isso não faz parte do Site Essencial. Você já usa alguma plataforma de pagamentos? Não envie chaves ou dados de conta.');
    if(goal==='pedidos')return say({...next,asking:'scope'},'Para receber pedidos, dá para considerar um Catálogo Digital & Delivery: o cliente escolhe os itens e envia o pedido pelo WhatsApp do negócio. Pagamento online e estoque são à parte. Você quer que o cliente escolha os produtos antes de falar com sua equipe?');
    return say({...next,asking:'scope'},'Para apresentação, uma página simples faz sentido. O Site Essencial reúne as informações e um botão de contato. O que é mais importante destacar para quem visitar o site?');
  }
  if(sector){
    if(previous.sector?.name===sector.name && next.goal)return say({...next,asking:'scope'},'Já considerei o tipo de negócio e o que você quer fazer no site. Você pode acrescentar o que não pode faltar no formulário, e a equipe confere com você na proposta.');
    const known=previous.sector?.name===sector.name;
    const intro=known?'Já entendi o tipo de negócio.':`Entendi, é para ${sector.article} ${sector.name}.`;
    const label=planOf(next.planId)?.name.split(' / ')[0];
    const details=next.planId==='catalogo-delivery'?'No catálogo, você pode exibir os produtos e receber o pedido pelo WhatsApp.':`No ${label||'site'} dá para mostrar ${sector.facts}.`;
    return say({...next,service:next.service??'web',asking:'goal'},`${intro} ${details} ${askGoal}`);
  }
  if(next.companyName&&previous.companyName!==next.companyName)
    return say({...next,asking:next.sector?'goal':'sector'},next.sector?(next.goal?'Anotei o nome da marca. Se quiser seguir, abra o formulário e envie o pedido para a equipe.':`Anotei o nome da marca. ${askGoal}`):'Anotei o nome da marca. Qual é o ramo do negócio?');
  if(next.service==='web'){
    if(/\b(seria|e|quero|preciso)\b.*\b(para|pra)\b|^(para|pra)\b/.test(q))return say({...next,asking:'goal'},`Entendi que você tem um negócio em mente, mas não identifiquei o ramo com segurança. ${askGoal}`);
    if(planId)return say({...next,asking:'sector'},`${planCopy[planId]} Para que tipo de negócio ou projeto seria?`);
    if(previous.asking==='scope')return say(next,'Esse detalhe ajuda a definir o projeto. Se preferir, descreva o que não pode faltar no formulário para a equipe analisar; conversar aqui não envia um pedido de orçamento.');
    return say({...next,asking:next.sector?'goal':'sector'},next.sector?askGoal:'Para que tipo de negócio ou projeto seria o site?');
  }
  return say({...next,asking:'service'},guidance(next));
}
