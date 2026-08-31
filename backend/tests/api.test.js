/**
 * Testes de integração da API REST (supertest) sobre um PostgreSQL em memória.
 * Cobrem o fluxo central: cadastro, login, criação de grupo, despesa com
 * divisão, acerto otimizado e confirmação de pagamento.
 */
process.env.JWT_SECRET = 'segredo-de-teste';
const request = require('supertest');
const { criarBancoDeTeste } = require('./helpers/testDb');
const createApp = require('../src/app');

let app;

beforeEach(() => {
  criarBancoDeTeste(); // banco limpo a cada teste
  app = createApp();
});

// Cadastra e autentica um usuário, devolvendo { token, usuario }.
async function novoUsuario(over = {}) {
  const dados = {
    nome_completo: 'Ana Lima',
    apelido: 'Ana',
    email: 'ana@email.com',
    senha: 'senha123',
    ...over,
  };
  const res = await request(app).post('/api/auth/register').send(dados);
  return res.body;
}

const auth = (token) => ({ Authorization: `Bearer ${token}` });

describe('Autenticação (RF1, RF2)', () => {
  test('cadastra usuário e devolve token', async () => {
    const res = await request(app).post('/api/auth/register').send({
      nome_completo: 'Ana Lima',
      apelido: 'Ana',
      email: 'ana@email.com',
      senha: 'senha123',
    });
    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(res.body.usuario.email).toBe('ana@email.com');
    expect(res.body.usuario.senha_hash).toBeUndefined(); // não vaza o hash
  });

  test('rejeita senha curta', async () => {
    const res = await request(app).post('/api/auth/register').send({
      nome_completo: 'X', apelido: 'X', email: 'x@e.com', senha: '123',
    });
    expect(res.status).toBe(400);
  });

  test('rejeita e-mail duplicado', async () => {
    await novoUsuario();
    const res = await request(app).post('/api/auth/register').send({
      nome_completo: 'Outra', apelido: 'Outra', email: 'ana@email.com', senha: 'senha123',
    });
    expect(res.status).toBe(409);
  });

  test('login válido e inválido', async () => {
    await novoUsuario();
    const ok = await request(app).post('/api/auth/login')
      .send({ email: 'ana@email.com', senha: 'senha123' });
    expect(ok.status).toBe(200);
    expect(ok.body.token).toBeDefined();

    const bad = await request(app).post('/api/auth/login')
      .send({ email: 'ana@email.com', senha: 'errada' });
    expect(bad.status).toBe(401);
  });

  test('rota protegida exige token', async () => {
    const res = await request(app).get('/api/groups');
    expect(res.status).toBe(401);
  });
});

describe('Grupos e despesas (RF3–RF7)', () => {
  test('cria grupo e adiciona o criador como membro', async () => {
    const { token } = await novoUsuario();
    const res = await request(app).post('/api/groups')
      .set(auth(token)).send({ nome: 'Viagem Praia', descricao: 'Praia' });
    expect(res.status).toBe(201);
    expect(res.body.grupo.nome).toBe('Viagem Praia');

    const lista = await request(app).get('/api/groups').set(auth(token));
    expect(lista.body.grupos).toHaveLength(1);
    expect(lista.body.grupos[0].total_membros).toBe(1);
  });

  test('adiciona membro por e-mail', async () => {
    const ana = await novoUsuario();
    await novoUsuario({ email: 'bruno@email.com', apelido: 'Bruno', nome_completo: 'Bruno' });

    const grupo = await request(app).post('/api/groups')
      .set(auth(ana.token)).send({ nome: 'G' });
    const idGrupo = grupo.body.grupo.id_grupo;

    const add = await request(app).post(`/api/groups/${idGrupo}/members`)
      .set(auth(ana.token)).send({ email: 'bruno@email.com' });
    expect(add.status).toBe(201);

    const det = await request(app).get(`/api/groups/${idGrupo}`).set(auth(ana.token));
    expect(det.body.membros).toHaveLength(2);
  });

  test('registra despesa com divisão igualitária e calcula saldos', async () => {
    const ana = await novoUsuario();
    const bruno = await novoUsuario({ email: 'bruno@email.com', apelido: 'Bruno', nome_completo: 'Bruno' });

    const grupo = await request(app).post('/api/groups')
      .set(auth(ana.token)).send({ nome: 'G' });
    const id = grupo.body.grupo.id_grupo;
    await request(app).post(`/api/groups/${id}/members`)
      .set(auth(ana.token)).send({ email: 'bruno@email.com' });

    // Ana paga 100, dividido igualmente: cada um deve 50.
    const desp = await request(app).post(`/api/groups/${id}/expenses`)
      .set(auth(ana.token)).send({
        descricao: 'Jantar', valor: 100, categoria: 'Alimentação',
        id_pagador: ana.usuario.id_usuario, tipo_divisao: 'igual',
      });
    expect(desp.status).toBe(201);

    const det = await request(app).get(`/api/groups/${id}`).set(auth(ana.token));
    const saldoAna = det.body.saldos.find((s) => s.id_usuario === ana.usuario.id_usuario).saldo;
    const saldoBruno = det.body.saldos.find((s) => s.id_usuario === bruno.usuario.id_usuario).saldo;
    expect(saldoAna).toBe(50);
    expect(saldoBruno).toBe(-50);
  });

  test('divisão personalizada deve somar o valor total', async () => {
    const ana = await novoUsuario();
    const grupo = await request(app).post('/api/groups').set(auth(ana.token)).send({ nome: 'G' });
    const id = grupo.body.grupo.id_grupo;

    const ruim = await request(app).post(`/api/groups/${id}/expenses`)
      .set(auth(ana.token)).send({
        descricao: 'X', valor: 100, tipo_divisao: 'personalizada',
        divisoes: [{ id_usuario: ana.usuario.id_usuario, valor_devido: 40 }],
      });
    expect(ruim.status).toBe(400); // 40 != 100
  });

  test('não-membro não acessa o grupo', async () => {
    const ana = await novoUsuario();
    const estranho = await novoUsuario({ email: 'z@e.com', apelido: 'Z', nome_completo: 'Z' });
    const grupo = await request(app).post('/api/groups').set(auth(ana.token)).send({ nome: 'G' });
    const id = grupo.body.grupo.id_grupo;

    const res = await request(app).get(`/api/groups/${id}`).set(auth(estranho.token));
    expect(res.status).toBe(403);
  });
});

describe('Acerto otimizado e confirmação (RF8, RF9)', () => {
  async function montarGrupoComSaldos() {
    const ana = await novoUsuario();
    const bruno = await novoUsuario({ email: 'bruno@email.com', apelido: 'Bruno', nome_completo: 'Bruno' });
    const carla = await novoUsuario({ email: 'carla@email.com', apelido: 'Carla', nome_completo: 'Carla' });

    const grupo = await request(app).post('/api/groups').set(auth(ana.token)).send({ nome: 'Viagem' });
    const id = grupo.body.grupo.id_grupo;
    for (const e of ['bruno@email.com', 'carla@email.com']) {
      await request(app).post(`/api/groups/${id}/members`).set(auth(ana.token)).send({ email: e });
    }
    // Ana paga 90, dividido igual entre os 3: cada deve 30. Ana +60, Bruno -30, Carla -30.
    await request(app).post(`/api/groups/${id}/expenses`).set(auth(ana.token)).send({
      descricao: 'Jantar', valor: 90, id_pagador: ana.usuario.id_usuario, tipo_divisao: 'igual',
    });
    return { id, ana, bruno, carla };
  }

  test('gera acerto otimizado (Bruno e Carla pagam Ana)', async () => {
    const { id, ana, bruno, carla } = await montarGrupoComSaldos();
    const res = await request(app).get(`/api/groups/${id}/settlement`).set(auth(ana.token));
    expect(res.status).toBe(200);
    expect(res.body.total_transferencias).toBe(2);
    const valores = res.body.transferencias.map((t) => ({ de: t.de, para: t.para, valor: t.valor }));
    expect(valores).toContainEqual({ de: bruno.usuario.id_usuario, para: ana.usuario.id_usuario, valor: 30 });
    expect(valores).toContainEqual({ de: carla.usuario.id_usuario, para: ana.usuario.id_usuario, valor: 30 });
  });

  test('confirmar pagamento ajusta o saldo do grupo', async () => {
    const { id, ana, bruno } = await montarGrupoComSaldos();
    const conf = await request(app).post(`/api/groups/${id}/settlement/confirm`)
      .set(auth(ana.token)).send({
        id_pagador: bruno.usuario.id_usuario,
        id_recebedor: ana.usuario.id_usuario,
        valor: 30,
      });
    expect(conf.status).toBe(201);

    // Após o pagamento de Bruno, ele fica quite e Ana cai para +30.
    const det = await request(app).get(`/api/groups/${id}`).set(auth(ana.token));
    const sAna = det.body.saldos.find((s) => s.id_usuario === ana.usuario.id_usuario).saldo;
    const sBruno = det.body.saldos.find((s) => s.id_usuario === bruno.usuario.id_usuario).saldo;
    expect(sBruno).toBe(0);
    expect(sAna).toBe(30);
  });
});

describe('Notificações (RF11)', () => {
  test('nova despesa gera notificação para os participantes', async () => {
    const ana = await novoUsuario();
    const bruno = await novoUsuario({ email: 'bruno@email.com', apelido: 'Bruno', nome_completo: 'Bruno' });
    const grupo = await request(app).post('/api/groups').set(auth(ana.token)).send({ nome: 'G' });
    const id = grupo.body.grupo.id_grupo;
    await request(app).post(`/api/groups/${id}/members`).set(auth(ana.token)).send({ email: 'bruno@email.com' });

    await request(app).post(`/api/groups/${id}/expenses`).set(auth(ana.token)).send({
      descricao: 'Mercado', valor: 80, id_pagador: ana.usuario.id_usuario, tipo_divisao: 'igual',
    });

    // Bruno recebe a notificação; Ana (pagadora) não.
    const notifBruno = await request(app).get('/api/notifications').set(auth(bruno.token));
    expect(notifBruno.body.nao_lidas).toBe(1);
    expect(notifBruno.body.notificacoes[0].tipo).toBe('nova_despesa');

    const notifAna = await request(app).get('/api/notifications').set(auth(ana.token));
    expect(notifAna.body.nao_lidas).toBe(0);
  });

  test('marca notificação como lida', async () => {
    const ana = await novoUsuario();
    const bruno = await novoUsuario({ email: 'bruno@email.com', apelido: 'Bruno', nome_completo: 'Bruno' });
    const grupo = await request(app).post('/api/groups').set(auth(ana.token)).send({ nome: 'G' });
    const id = grupo.body.grupo.id_grupo;
    await request(app).post(`/api/groups/${id}/members`).set(auth(ana.token)).send({ email: 'bruno@email.com' });
    await request(app).post(`/api/groups/${id}/expenses`).set(auth(ana.token)).send({
      descricao: 'Mercado', valor: 80, id_pagador: ana.usuario.id_usuario, tipo_divisao: 'igual',
    });

    const lista = await request(app).get('/api/notifications').set(auth(bruno.token));
    const idNotif = lista.body.notificacoes[0].id_notificacao;
    await request(app).put(`/api/notifications/${idNotif}/read`).set(auth(bruno.token));

    const depois = await request(app).get('/api/notifications').set(auth(bruno.token));
    expect(depois.body.nao_lidas).toBe(0);
  });
});

describe('Edição e exclusão (CRUD completo)', () => {
  // Cria um grupo com Ana (admin) e Bruno (comum) já como membros.
  async function grupoComDois() {
    const ana = await novoUsuario();
    const bruno = await novoUsuario({ email: 'bruno@email.com', apelido: 'Bruno', nome_completo: 'Bruno' });
    const grupo = await request(app).post('/api/groups').set(auth(ana.token)).send({ nome: 'Viagem' });
    const id = grupo.body.grupo.id_grupo;
    await request(app).post(`/api/groups/${id}/members`).set(auth(ana.token)).send({ email: 'bruno@email.com' });
    return { id, ana, bruno };
  }

  test('admin edita o nome do grupo', async () => {
    const { id, ana } = await grupoComDois();
    const res = await request(app).put(`/api/groups/${id}`)
      .set(auth(ana.token)).send({ nome: 'Viagem Praia', descricao: 'Feriado' });
    expect(res.status).toBe(200);
    expect(res.body.grupo.nome).toBe('Viagem Praia');
    expect(res.body.grupo.descricao).toBe('Feriado');
  });

  test('membro comum não pode editar o grupo', async () => {
    const { id, bruno } = await grupoComDois();
    const res = await request(app).put(`/api/groups/${id}`)
      .set(auth(bruno.token)).send({ nome: 'Hackeado' });
    expect(res.status).toBe(403);
  });

  test('admin exclui o grupo e ele some da lista', async () => {
    const { id, ana } = await grupoComDois();
    const del = await request(app).delete(`/api/groups/${id}`).set(auth(ana.token));
    expect(del.status).toBe(200);

    const lista = await request(app).get('/api/groups').set(auth(ana.token));
    expect(lista.body.grupos).toHaveLength(0);

    const det = await request(app).get(`/api/groups/${id}`).set(auth(ana.token));
    expect(det.status).toBe(403); // não é mais membro de nada
  });

  test('membro comum não pode excluir o grupo', async () => {
    const { id, bruno } = await grupoComDois();
    const res = await request(app).delete(`/api/groups/${id}`).set(auth(bruno.token));
    expect(res.status).toBe(403);
  });

  test('exclui despesa e os saldos voltam a zero', async () => {
    const { id, ana } = await grupoComDois();
    const desp = await request(app).post(`/api/groups/${id}/expenses`).set(auth(ana.token)).send({
      descricao: 'Jantar', valor: 100, id_pagador: ana.usuario.id_usuario, tipo_divisao: 'igual',
    });
    const idDespesa = desp.body.despesa.id_despesa;

    const del = await request(app).delete(`/api/groups/${id}/expenses/${idDespesa}`).set(auth(ana.token));
    expect(del.status).toBe(200);

    const det = await request(app).get(`/api/groups/${id}`).set(auth(ana.token));
    expect(det.body.total_despesas).toBe(0);
    det.body.saldos.forEach((s) => expect(s.saldo).toBe(0));
  });

  test('edita despesa e os saldos são recalculados', async () => {
    const { id, ana, bruno } = await grupoComDois();
    const desp = await request(app).post(`/api/groups/${id}/expenses`).set(auth(ana.token)).send({
      descricao: 'Jantar', valor: 100, id_pagador: ana.usuario.id_usuario, tipo_divisao: 'igual',
    });
    const idDespesa = desp.body.despesa.id_despesa;

    // Sobe para 200: Ana +100, Bruno -100.
    const edit = await request(app).put(`/api/groups/${id}/expenses/${idDespesa}`)
      .set(auth(ana.token)).send({ valor: 200, tipo_divisao: 'igual' });
    expect(edit.status).toBe(200);

    const det = await request(app).get(`/api/groups/${id}`).set(auth(ana.token));
    const sAna = det.body.saldos.find((s) => s.id_usuario === ana.usuario.id_usuario).saldo;
    const sBruno = det.body.saldos.find((s) => s.id_usuario === bruno.usuario.id_usuario).saldo;
    expect(sAna).toBe(100);
    expect(sBruno).toBe(-100);
  });

  test('remove membro sem movimentação financeira', async () => {
    const { id, ana, bruno } = await grupoComDois();
    const del = await request(app).delete(`/api/groups/${id}/members/${bruno.usuario.id_usuario}`)
      .set(auth(ana.token));
    expect(del.status).toBe(200);

    const det = await request(app).get(`/api/groups/${id}`).set(auth(ana.token));
    expect(det.body.membros).toHaveLength(1);
  });

  test('não remove membro que já participa de despesas', async () => {
    const { id, ana, bruno } = await grupoComDois();
    await request(app).post(`/api/groups/${id}/expenses`).set(auth(ana.token)).send({
      descricao: 'Jantar', valor: 100, id_pagador: ana.usuario.id_usuario, tipo_divisao: 'igual',
    });
    const del = await request(app).delete(`/api/groups/${id}/members/${bruno.usuario.id_usuario}`)
      .set(auth(ana.token));
    expect(del.status).toBe(400); // Bruno tem divisão na despesa
  });

  test('o criador não pode sair do próprio grupo', async () => {
    const { id, ana } = await grupoComDois();
    const del = await request(app).delete(`/api/groups/${id}/members/${ana.usuario.id_usuario}`)
      .set(auth(ana.token));
    expect(del.status).toBe(400);
  });

  test('membro comum sai do grupo (self-leave)', async () => {
    const { id, bruno } = await grupoComDois();
    const del = await request(app).delete(`/api/groups/${id}/members/${bruno.usuario.id_usuario}`)
      .set(auth(bruno.token));
    expect(del.status).toBe(200);
  });

  test('exclui uma notificação', async () => {
    const ana = await novoUsuario();
    const bruno = await novoUsuario({ email: 'bruno@email.com', apelido: 'Bruno', nome_completo: 'Bruno' });
    const grupo = await request(app).post('/api/groups').set(auth(ana.token)).send({ nome: 'G' });
    const id = grupo.body.grupo.id_grupo;
    await request(app).post(`/api/groups/${id}/members`).set(auth(ana.token)).send({ email: 'bruno@email.com' });
    await request(app).post(`/api/groups/${id}/expenses`).set(auth(ana.token)).send({
      descricao: 'Mercado', valor: 80, id_pagador: ana.usuario.id_usuario, tipo_divisao: 'igual',
    });

    const lista = await request(app).get('/api/notifications').set(auth(bruno.token));
    const idNotif = lista.body.notificacoes[0].id_notificacao;
    const del = await request(app).delete(`/api/notifications/${idNotif}`).set(auth(bruno.token));
    expect(del.status).toBe(200);

    const depois = await request(app).get('/api/notifications').set(auth(bruno.token));
    expect(depois.body.notificacoes).toHaveLength(0);
  });
});
