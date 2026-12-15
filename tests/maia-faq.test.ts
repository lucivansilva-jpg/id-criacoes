import { test } from 'node:test';
import assert from 'node:assert/strict';
import { answerMaiaQuestion as answer } from '../src/components/maiaFaq';
test('pergunta sobre estoque foge do briefing e não promete preço', () => {
  assert.match(answer('Vocês conseguem ligar o estoque com o caixa?')!, /orçada à parte/);
});
test('reconhece perguntas com assuntos combinados', () => {
  const reply = answer('Integra estoque e quanto custa a manutenção?')!;
  assert.match(reply, /estoque/);
  assert.match(reply, /manutenção/);
});
test('não inventa resposta e preserva o briefing', () => {
  assert.match(answer('Vocês integram com plataforma X por R$ 25?')!, /Não tenho/);
  assert.equal(answer('Comércio de bairro'), undefined);
});
