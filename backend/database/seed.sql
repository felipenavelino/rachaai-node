-- ============================================================================
--  RachaAí — Dados de exemplo (seed)
--  Reproduz o cenário dos protótipos. Todas as senhas são "senha123".
--  O hash abaixo foi gerado com bcrypt (10 rounds).
--  Execute após o schema.sql.
-- ============================================================================

-- Limpa dados preservando a estrutura.
TRUNCATE notificacao, acerto, divisao, despesa, membro_grupo, grupo, usuario
  RESTART IDENTITY CASCADE;

-- ---------------------------------------------------------------------------
-- Usuários (senha de todos: senha123)
-- ---------------------------------------------------------------------------
INSERT INTO usuario (nome_completo, apelido, email, senha_hash) VALUES
  ('Ana Lima',       'Ana',   'ana@email.com',   '$2a$10$/7zFJb6pt.O9QUJVM15AfONe0eaNRpaxaT2yq4vDOdNloxj9AK2/q'),
  ('Bruno Souza',    'Bruno', 'bruno@email.com', '$2a$10$/7zFJb6pt.O9QUJVM15AfONe0eaNRpaxaT2yq4vDOdNloxj9AK2/q'),
  ('Carla Dias',     'Carla', 'carla@email.com', '$2a$10$/7zFJb6pt.O9QUJVM15AfONe0eaNRpaxaT2yq4vDOdNloxj9AK2/q'),
  ('Diego Martins',  'Diego', 'diego@email.com', '$2a$10$/7zFJb6pt.O9QUJVM15AfONe0eaNRpaxaT2yq4vDOdNloxj9AK2/q');
-- ids: 1=Ana, 2=Bruno, 3=Carla, 4=Diego

-- ---------------------------------------------------------------------------
-- GRUPO 1: Viagem Praia (Ana, Bruno, Carla, Diego)
-- Saldos resultantes: Ana +45, Bruno -30, Carla -15, Diego 0 (quite)
-- Acerto otimizado: Bruno -> Ana R$30 e Carla -> Ana R$15.
-- ---------------------------------------------------------------------------
INSERT INTO grupo (nome, descricao, id_criador) VALUES
  ('Viagem Praia', 'Fim de semana na praia com a galera.', 1); -- id_grupo = 1

INSERT INTO membro_grupo (id_usuario, id_grupo, papel) VALUES
  (1, 1, 'admin'), (2, 1, 'comum'), (3, 1, 'comum'), (4, 1, 'comum');

-- Despesas (todas rateadas igualmente entre os 4; cada um deve valor/4).
INSERT INTO despesa (id_grupo, id_pagador, descricao, valor, categoria) VALUES
  (1, 1, 'Jantar restaurante', 90.00, 'Alimentação'),  -- 1
  (1, 1, 'Ingressos',          60.00, 'Lazer'),         -- 2
  (1, 2, 'Uber p/ a praia',    48.00, 'Transporte'),    -- 3
  (1, 2, 'Estacionamento',     27.00, 'Transporte'),    -- 4
  (1, 3, 'Mercado',            90.00, 'Mercado'),       -- 5
  (1, 4, 'Café da manhã',      65.00, 'Alimentação'),   -- 6
  (1, 4, 'Pousada (diária)',   40.00, 'Hospedagem');    -- 7

-- Divisões igualitárias entre os 4 membros (id_despesa, id_usuario, valor).
INSERT INTO divisao (id_despesa, id_usuario, valor_devido) VALUES
  (1,1,22.50),(1,2,22.50),(1,3,22.50),(1,4,22.50),
  (2,1,15.00),(2,2,15.00),(2,3,15.00),(2,4,15.00),
  (3,1,12.00),(3,2,12.00),(3,3,12.00),(3,4,12.00),
  (4,1, 6.75),(4,2, 6.75),(4,3, 6.75),(4,4, 6.75),
  (5,1,22.50),(5,2,22.50),(5,3,22.50),(5,4,22.50),
  (6,1,16.25),(6,2,16.25),(6,3,16.25),(6,4,16.25),
  (7,1,10.00),(7,2,10.00),(7,3,10.00),(7,4,10.00);

-- ---------------------------------------------------------------------------
-- GRUPO 2: Apê 302 (Ana, Bruno, Carla) — Ana fica devedora (-25)
-- ---------------------------------------------------------------------------
INSERT INTO grupo (nome, descricao, id_criador) VALUES
  ('Apê 302', 'Despesas recorrentes do apartamento.', 2); -- id_grupo = 2

INSERT INTO membro_grupo (id_usuario, id_grupo, papel) VALUES
  (2, 2, 'admin'), (1, 2, 'comum'), (3, 2, 'comum');

INSERT INTO despesa (id_grupo, id_pagador, descricao, valor, categoria) VALUES
  (2, 2, 'Conta de luz',          90.00, 'Contas'),  -- 8
  (2, 3, 'Internet',              45.00, 'Contas'),  -- 9
  (2, 1, 'Produtos de limpeza',   30.00, 'Casa');    -- 10

-- Rateio igual entre os 3 (valor/3 = 30, 15 e 10 respectivamente).
INSERT INTO divisao (id_despesa, id_usuario, valor_devido) VALUES
  (8,1,30.00),(8,2,30.00),(8,3,30.00),
  (9,1,15.00),(9,2,15.00),(9,3,15.00),
  (10,1,10.00),(10,2,10.00),(10,3,10.00);
-- Saldos: Ana 30-55=-25, Bruno 90-55=+35, Carla 45-55=-10.

-- ---------------------------------------------------------------------------
-- GRUPO 3: Churras (Ana, Bruno, Carla, Diego) — Ana credora (+10)
-- ---------------------------------------------------------------------------
INSERT INTO grupo (nome, descricao, id_criador) VALUES
  ('Churras', 'Churrasco de fim de mês.', 4); -- id_grupo = 3

INSERT INTO membro_grupo (id_usuario, id_grupo, papel) VALUES
  (4, 3, 'admin'), (1, 3, 'comum'), (2, 3, 'comum'), (3, 3, 'comum');

INSERT INTO despesa (id_grupo, id_pagador, descricao, valor, categoria) VALUES
  (3, 1, 'Carne e carvão', 20.00, 'Alimentação'), -- 11
  (3, 2, 'Bebidas',        20.00, 'Bebidas');     -- 12

INSERT INTO divisao (id_despesa, id_usuario, valor_devido) VALUES
  (11,1,5.00),(11,2,5.00),(11,3,5.00),(11,4,5.00),
  (12,1,5.00),(12,2,5.00),(12,3,5.00),(12,4,5.00);
-- Saldos: Ana 20-10=+10, Bruno 20-10=+10, Carla -10, Diego -10.

-- ---------------------------------------------------------------------------
-- Notificações de exemplo para a Ana (id 1)
-- ---------------------------------------------------------------------------
INSERT INTO notificacao (id_usuario, tipo, mensagem, lida) VALUES
  (1, 'nova_despesa',    'Nova despesa "Mercado" em Viagem Praia: você deve R$ 22,50.', FALSE),
  (1, 'divida_pendente', 'Você tem dívidas pendentes no grupo Apê 302.',               FALSE),
  (1, 'lembrete_pagamento', 'Lembrete: confirme o acerto do grupo Viagem Praia.',      TRUE);
