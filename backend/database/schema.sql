-- ============================================================================
--  RachaAí — Esquema do Banco de Dados (PostgreSQL)
--  Implementa o Diagrama Entidade-Relacionamento (DER) com as 7 entidades:
--  USUARIO, GRUPO, MEMBRO_GRUPO, DESPESA, DIVISAO, ACERTO e NOTIFICACAO.
-- ============================================================================

-- Remove os objetos existentes (ordem inversa às dependências de FK).
DROP TABLE IF EXISTS notificacao CASCADE;
DROP TABLE IF EXISTS acerto       CASCADE;
DROP TABLE IF EXISTS divisao      CASCADE;
DROP TABLE IF EXISTS despesa      CASCADE;
DROP TABLE IF EXISTS membro_grupo CASCADE;
DROP TABLE IF EXISTS grupo        CASCADE;
DROP TABLE IF EXISTS usuario      CASCADE;

-- ----------------------------------------------------------------------------
-- USUARIO — núcleo do sistema: dados pessoais e credenciais de acesso.
-- ----------------------------------------------------------------------------
CREATE TABLE usuario (
    id_usuario     SERIAL       PRIMARY KEY,
    nome_completo  VARCHAR(150) NOT NULL,
    apelido        VARCHAR(60)  NOT NULL,
    email          VARCHAR(150) NOT NULL UNIQUE,
    senha_hash     VARCHAR(255) NOT NULL,
    avatar_url     VARCHAR(500),
    data_criacao   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ----------------------------------------------------------------------------
-- GRUPO — espaço compartilhado onde as despesas são registradas.
-- ----------------------------------------------------------------------------
CREATE TABLE grupo (
    id_grupo      SERIAL       PRIMARY KEY,
    nome          VARCHAR(120) NOT NULL,
    descricao     TEXT,
    id_criador    INTEGER      NOT NULL REFERENCES usuario(id_usuario) ON DELETE RESTRICT,
    data_criacao  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ----------------------------------------------------------------------------
-- MEMBRO_GRUPO — entidade associativa que resolve o N:N entre usuário e grupo.
-- Registra o papel ('admin' ou 'comum') e a data de entrada.
-- ----------------------------------------------------------------------------
CREATE TABLE membro_grupo (
    id_membro     SERIAL      PRIMARY KEY,
    id_usuario    INTEGER     NOT NULL REFERENCES usuario(id_usuario) ON DELETE CASCADE,
    id_grupo      INTEGER     NOT NULL REFERENCES grupo(id_grupo)     ON DELETE CASCADE,
    papel         VARCHAR(20) NOT NULL DEFAULT 'comum'
                  CHECK (papel IN ('admin', 'comum')),
    data_entrada  TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (id_usuario, id_grupo)
);

-- ----------------------------------------------------------------------------
-- DESPESA — cada gasto lançado em um grupo, com o pagador associado.
-- ----------------------------------------------------------------------------
CREATE TABLE despesa (
    id_despesa  SERIAL         PRIMARY KEY,
    id_grupo    INTEGER        NOT NULL REFERENCES grupo(id_grupo)     ON DELETE CASCADE,
    id_pagador  INTEGER        NOT NULL REFERENCES usuario(id_usuario) ON DELETE RESTRICT,
    descricao   VARCHAR(200)   NOT NULL,
    valor       NUMERIC(12, 2) NOT NULL CHECK (valor > 0),
    categoria   VARCHAR(60)    NOT NULL DEFAULT 'Outros',
    data        TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ----------------------------------------------------------------------------
-- DIVISAO — entidade associativa que resolve o N:N entre despesa e usuário.
-- Armazena, para cada despesa, quanto cada participante deve (rateio).
-- ----------------------------------------------------------------------------
CREATE TABLE divisao (
    id_divisao   SERIAL         PRIMARY KEY,
    id_despesa   INTEGER        NOT NULL REFERENCES despesa(id_despesa) ON DELETE CASCADE,
    id_usuario   INTEGER        NOT NULL REFERENCES usuario(id_usuario) ON DELETE RESTRICT,
    valor_devido NUMERIC(12, 2) NOT NULL CHECK (valor_devido >= 0),
    UNIQUE (id_despesa, id_usuario)
);

-- ----------------------------------------------------------------------------
-- ACERTO — transferência necessária para quitar o grupo (pagador -> recebedor).
-- ----------------------------------------------------------------------------
CREATE TABLE acerto (
    id_acerto    SERIAL         PRIMARY KEY,
    id_grupo     INTEGER        NOT NULL REFERENCES grupo(id_grupo)     ON DELETE CASCADE,
    id_pagador   INTEGER        NOT NULL REFERENCES usuario(id_usuario) ON DELETE RESTRICT,
    id_recebedor INTEGER        NOT NULL REFERENCES usuario(id_usuario) ON DELETE RESTRICT,
    valor        NUMERIC(12, 2) NOT NULL CHECK (valor > 0),
    status       VARCHAR(20)    NOT NULL DEFAULT 'pendente'
                 CHECK (status IN ('pendente', 'confirmado')),
    data         TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK (id_pagador <> id_recebedor)
);

-- ----------------------------------------------------------------------------
-- NOTIFICACAO — mensagens direcionadas a cada usuário.
-- ----------------------------------------------------------------------------
CREATE TABLE notificacao (
    id_notificacao SERIAL      PRIMARY KEY,
    id_usuario     INTEGER     NOT NULL REFERENCES usuario(id_usuario) ON DELETE CASCADE,
    tipo           VARCHAR(40) NOT NULL
                   CHECK (tipo IN ('nova_despesa', 'divida_pendente',
                                   'lembrete_pagamento', 'confirmacao_quitacao')),
    mensagem       TEXT        NOT NULL,
    lida           BOOLEAN     NOT NULL DEFAULT FALSE,
    data           TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ----------------------------------------------------------------------------
-- Índices auxiliares para as consultas mais frequentes.
-- ----------------------------------------------------------------------------
CREATE INDEX idx_membro_grupo_usuario ON membro_grupo (id_usuario);
CREATE INDEX idx_membro_grupo_grupo   ON membro_grupo (id_grupo);
CREATE INDEX idx_despesa_grupo        ON despesa (id_grupo);
CREATE INDEX idx_divisao_despesa      ON divisao (id_despesa);
CREATE INDEX idx_acerto_grupo         ON acerto (id_grupo);
CREATE INDEX idx_notificacao_usuario  ON notificacao (id_usuario);
