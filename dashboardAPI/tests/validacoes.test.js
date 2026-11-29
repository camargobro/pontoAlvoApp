import assert from 'node:assert/strict';
import test from 'node:test';
import { camposAcaoValidos, dataAcaoValida, verificaIdPonto } from '../regrasNegocios/regrasNegociosAcoes.js';
import { validarAgendamento } from '../regrasNegocios/regraNegociosAgendamentos.js';
import { exigirEmpresa, exigirPapel } from '../middlewares/exigirPapel.js';
import { objectIdValido } from '../middlewares/validarObjectId.js';
import { Pontos, getPontoById } from '../model/modelPonto.js';
import { Acoes, getAcao } from '../model/modelAcao.js';
import { Agendamentos, getAgendamentoById } from '../model/modelAgendamentos.js';

const idValido = '64b64c2f4d2a9e3a8c1f1234';

test('ação valida inteiro não negativo com limite e data ISO estrita', () => {
  const campos = {
    pontoId: idValido,
    data: '2026-02-28',
    leads: 10,
    vendas: '2',
    degustacao_tele: 0
  };

  assert.equal(camposAcaoValidos(campos), true);
  assert.equal(camposAcaoValidos({ ...campos, vendas: 1000000 }), true);
  assert.equal(dataAcaoValida('2026-02-30'), false);
  assert.equal(dataAcaoValida('28/02/2026'), false);
  assert.equal(camposAcaoValidos({ ...campos, vendas: 1.5 }), false);
  assert.equal(camposAcaoValidos({ ...campos, vendas: -1 }), false);
  assert.equal(camposAcaoValidos({ ...campos, vendas: 1000001 }), false);
});

test('agendamento aceita apenas calendário inteiro e data de calendário válida', async () => {
  const agendamento = {
    calendario: 1,
    data: '2026-03-15',
    hora: '09:00 às 10:00',
    pontoId: idValido,
    responsavel: 'Ana',
    contato: '11999999999'
  };

  assert.equal(await validarAgendamento(agendamento), true);
  assert.equal(await validarAgendamento({ ...agendamento, calendario: '1' }), false);
  assert.equal(await validarAgendamento({ ...agendamento, data: '2026-02-30' }), false);
});

test('IDs aceitam apenas ObjectId hexadecimal de 24 caracteres', () => {
  assert.equal(objectIdValido(idValido), true);
  assert.equal(objectIdValido('64b64c2f4d2a9e3a8c1f123'), false);
  assert.equal(objectIdValido('not-an-object-id-1234567'), false);
});

test('papel e vínculo de empresa são obrigatórios para autorização', () => {
  const res = {
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    }
  };
  let continuou = false;

  exigirPapel('gestor')({ usuario: { papel: 'colaborador' } }, res, () => {
    continuou = true;
  });
  assert.equal(res.statusCode, 403);
  assert.equal(continuou, false);

  res.statusCode = null;
  exigirPapel('gestor')({ usuario: { papel: 'gestor' } }, res, () => {
    continuou = true;
  });
  assert.equal(continuou, true);

  res.statusCode = null;
  exigirEmpresa({ empresaId: null }, res, () => {
    continuou = true;
  });
  assert.equal(res.statusCode, 403);
});

test('consultas de ponto, ação e agendamento sempre filtram pela empresa', async (t) => {
  const verificacoes = [
    [Pontos, getPontoById, [idValido, 'empresa-a'], { _id: idValido, empresaId: 'empresa-a' }],
    [Acoes, getAcao, [idValido, 'empresa-b'], { _id: idValido, empresaId: 'empresa-b' }],
    [Agendamentos, getAgendamentoById, [idValido, 'empresa-c'], { _id: idValido, empresaId: 'empresa-c' }]
  ];

  for (const [model, consulta, argumentos, esperado] of verificacoes) {
    let filtro;
    t.mock.method(model, 'findOne', (condicoes) => {
      filtro = condicoes;
      return Promise.resolve(null);
    });

    await consulta(...argumentos);
    assert.deepEqual(filtro, esperado);
  }
});

test('falhas de banco na validação do ponto são propagadas, não convertidas em falso', async (t) => {
  t.mock.method(Pontos, 'findOne', () => Promise.reject(new Error('falha de banco')));
  await assert.rejects(verificaIdPonto(idValido, 'empresa-a'), /falha de banco/);
});
