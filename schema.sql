-- schema.sql — Caderneta do João (controle financeiro pessoal)
-- Compativel com PostgreSQL. Execute ANTES de dados.sql.
--
-- Uso (psql):
--   psql -U postgres -f schema.sql
--   psql -U postgres -d caderneta -f dados.sql

-- ---------------------------------------------------------------------------
-- Banco de dados
-- ---------------------------------------------------------------------------
-- CREATE DATABASE nao aceita IF NOT EXISTS no PostgreSQL;
-- se o banco ja existir, ignore o erro ou remova com DROP DATABASE caderneta;
CREATE DATABASE caderneta
    ENCODING 'UTF8'
    TEMPLATE template0;

\connect caderneta

-- ---------------------------------------------------------------------------
-- Limpeza (permite reexecutar o script)
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS lancamentos  CASCADE;
DROP TABLE IF EXISTS recorrencias CASCADE;
DROP TABLE IF EXISTS categorias   CASCADE;
DROP TABLE IF EXISTS contas       CASCADE;
DROP TABLE IF EXISTS usuarios     CASCADE;

-- ---------------------------------------------------------------------------
-- usuarios
-- ---------------------------------------------------------------------------
CREATE TABLE usuarios (
    usuario_id  INTEGER       PRIMARY KEY,
    nome        VARCHAR(120)  NOT NULL,
    email       VARCHAR(160)  NOT NULL UNIQUE,
    senha_hash  VARCHAR(255)  NOT NULL,
    criado_em   DATE          NOT NULL
);

-- ---------------------------------------------------------------------------
-- contas (corrente, cartao, especie, poupanca)
-- ---------------------------------------------------------------------------
CREATE TABLE contas (
    conta_id       INTEGER        PRIMARY KEY,
    usuario_id     INTEGER        NOT NULL REFERENCES usuarios (usuario_id),
    nome           VARCHAR(120)   NOT NULL,
    tipo           VARCHAR(20)    NOT NULL
                   CHECK (tipo IN ('corrente', 'cartao', 'especie', 'poupanca')),
    saldo_inicial  NUMERIC(12,2)  NOT NULL DEFAULT 0,
    data_abertura  DATE           NOT NULL
);

CREATE INDEX idx_contas_usuario ON contas (usuario_id);

-- ---------------------------------------------------------------------------
-- categorias (por usuario; entrada ou saida)
-- ---------------------------------------------------------------------------
CREATE TABLE categorias (
    categoria_id  INTEGER       PRIMARY KEY,
    usuario_id    INTEGER       NOT NULL REFERENCES usuarios (usuario_id),
    nome          VARCHAR(80)   NOT NULL,
    tipo          VARCHAR(10)   NOT NULL CHECK (tipo IN ('entrada', 'saida')),
    cor_hex       CHAR(7)       CHECK (cor_hex ~ '^#[0-9A-Fa-f]{6}$')
);

CREATE INDEX idx_categorias_usuario ON categorias (usuario_id);

-- ---------------------------------------------------------------------------
-- recorrencias (lancamentos previstos todo mes)
-- data_fim NULL = sem data de termino
-- ---------------------------------------------------------------------------
CREATE TABLE recorrencias (
    recorrencia_id  INTEGER        PRIMARY KEY,
    usuario_id      INTEGER        NOT NULL REFERENCES usuarios (usuario_id),
    conta_id        INTEGER        NOT NULL REFERENCES contas (conta_id),
    categoria_id    INTEGER        NOT NULL REFERENCES categorias (categoria_id),
    descricao       VARCHAR(200)   NOT NULL,
    valor_previsto  NUMERIC(12,2)  NOT NULL CHECK (valor_previsto > 0),
    dia_do_mes      SMALLINT       NOT NULL CHECK (dia_do_mes BETWEEN 1 AND 31),
    data_inicio     DATE           NOT NULL,
    data_fim        DATE,
    CHECK (data_fim IS NULL OR data_fim >= data_inicio)
);

CREATE INDEX idx_recorrencias_usuario ON recorrencias (usuario_id);

-- ---------------------------------------------------------------------------
-- lancamentos (movimentacoes realizadas)
-- recorrencia_id NULL = lancamento avulso
-- descricao e NULL-avel: os dados contem lancamentos sem descricao
-- ---------------------------------------------------------------------------
CREATE TABLE lancamentos (
    lancamento_id   INTEGER        PRIMARY KEY,
    usuario_id      INTEGER        NOT NULL REFERENCES usuarios (usuario_id),
    conta_id        INTEGER        NOT NULL REFERENCES contas (conta_id),
    categoria_id    INTEGER        NOT NULL REFERENCES categorias (categoria_id),
    recorrencia_id  INTEGER        REFERENCES recorrencias (recorrencia_id),
    tipo            VARCHAR(10)    NOT NULL CHECK (tipo IN ('entrada', 'saida')),
    valor           NUMERIC(12,2)  NOT NULL CHECK (valor > 0),
    data_lancamento DATE           NOT NULL,
    descricao       VARCHAR(200)
);

CREATE INDEX idx_lancamentos_usuario   ON lancamentos (usuario_id);
CREATE INDEX idx_lancamentos_conta     ON lancamentos (conta_id);
CREATE INDEX idx_lancamentos_categoria ON lancamentos (categoria_id);
CREATE INDEX idx_lancamentos_data      ON lancamentos (data_lancamento);
