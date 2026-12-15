export function answerMaiaQuestion(input: string): string | undefined {
  const q = input.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const isQuestion = q.includes('?') || /^(como|quanto|quando|qual|quais|tem |da pra |pode |posso |voces |e possivel|queria saber|gostaria de saber)\b/.test(q);
  if (!isQuestion) return;
  const answers: Array<[RegExp, string]> = [
    [/estoque|sistema de caixa|\berp\b/, 'A integração com estoque ou sistema de caixa é orçada à parte. A ID precisa avaliar qual sistema você usa e o que deve ser sincronizado, antes de prometer um valor ou prazo.'],
    [/manutencao|atualiza|suporte/, 'A manutenção varia conforme o plano. A proposta deve informar o que cobre, com que frequência e quanto custa. Peça para discriminar se as atualizações que você precisa estão incluídas.'],
    [/pix|checkout|pagamento/, 'Receber pagamentos no site do seu negócio é um adicional que precisa ser avaliado. O meio de pagar pelo projeto da ID Criações é outra coisa.'],
    [/cadastro|cadastr|quantos produtos/, 'O cadastro de produtos precisa entrar no orçamento com a quantidade e o que será incluído, como fotos, nomes e preços.'],
    [/contrato|cobranca/, 'A proposta deve explicar o serviço, os adicionais, os valores e o prazo antes da cobrança. O contrato deve corresponder exatamente ao que for aceito.'],
    [/\barte[s]?\b|postagem|redes sociais/, 'A ID Criações produz artes para redes sociais. Criação das peças não inclui postar nem administrar o perfil.'],
    [/logomarca|identidade visual|\blogo\b/, 'Logomarca e identidade visual têm escopos diferentes: a primeira é o símbolo e nome da marca; a segunda pode incluir versões, cores, fontes e orientações de uso. Confirme os arquivos e as revisões na proposta.'],
    [/prazo|demora|quanto tempo/, 'O prazo depende do que precisa ser entregue e dos materiais necessários. O prazo só deve ser confirmado na proposta.'],
    [/preco|valor|orcamento|quanto/, 'Consulte os planos no site para ver os preços publicados. Projetos fora do escopo de um plano precisam de orçamento, sem cobrança até o aceite.'],
    [/catalogo|loja online|vitrine/, 'Uma vitrine apresenta a empresa. Um catálogo organiza os produtos. Uma loja online, além disso, pode receber pagamentos e pedidos. Estoque, checkout e quantidade de produtos precisam estar discriminados na proposta.'],
  ];
  const hits = answers.filter(([rule]) => rule.test(q)).slice(0, 3);
  return hits.length ? hits.map(([, answer]) => answer).join('\n\n') : 'Não tenho uma orientação confirmada para essa dúvida. Você pode continuar o briefing ou incluir a pergunta no pedido de proposta.';
}
