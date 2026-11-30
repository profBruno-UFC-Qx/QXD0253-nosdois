# 📦 Entrega Final

## 💻 Como executar o projeto

### Pré-requisitos

- **Node.js:** versão 20 ou 22 LTS
- **Gerenciador de pacotes:** npm (incluso com o Node.js)
- **Git:** para clonar o repositório

### Passo a passo para execução local

1. **Clonar o repositório e acessar a pasta do projeto:**

   ```bash
   git clone https://github.com/profBruno-UFC-Qx/QXD0253-nosdois.git
   cd QXD0253-nosdois
   ```

2. **Configurar e iniciar o Back-end (Strapi):**

   ```bash
   cd backend
   npm install
   cp .env.example .env
   npm run develop
   ```

   O servidor da API e o painel administrativo serão iniciados em `http://localhost:1337` (painel em `http://localhost:1337/admin`).

   O banco de dados SQLite (`backend/.tmp/data.db`) já está versionado no repositório com as roles (Produtor e Vaqueiro), permissões e usuários de teste configurados.

3. **Configurar e iniciar o Front-end:**

   Em um segundo terminal, a partir da raiz do projeto:

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

   Acesse a aplicação no navegador pelo endereço exibido no terminal (geralmente `http://localhost:5173`).

## 🔑 Credenciais de acesso para teste

**Administrador do Strapi** (`http://localhost:1337/admin`):

- **E-mail:** `admin@fazendadigital.com`
- **Senha:** `FazendaDigital@2026`

**Papel: Produtor** (Aplicação Web):

- **Usuário:** `produtor`
- **E-mail:** `produtor@teste.com`
- **Senha:** `Teste12345`

**Papel: Vaqueiro** (Aplicação Web — vinculado ao Produtor acima):

- **Usuário:** `vaqueiro`
- **E-mail:** `vaqueiro@teste.com`
- **Senha:** `Teste12345`

## 🤖 Uso de ferramentas de Inteligência Artificial

**Ferramentas utilizadas:** Claude (Anthropic) e Gemini (Google).

**Como foram utilizadas e como ajudaram:**

- **Back-end (Strapi):** Auxílio na criação da extensão do plugin `users-permissions` (`strapi-server.ts`) em TypeScript para interceptar o fluxo padrão de registro (`/api/auth/local/register`), validar o e-mail do produtor responsável e atribuir automaticamente as roles (Produtor ou Vaqueiro) e o relacionamento entre eles.
- **Controllers e regras de negócio:** Apoio na estruturação dos controllers de `animal` e `registro-producao` para filtrar e associar registros ao produtor responsável, garantindo que o vaqueiro visualize e opere apenas os dados da propriedade à qual está vinculado.
- **Front-end e documentação:** Suporte no tratamento de mensagens de erro retornadas pela API do Strapi (`authService.ts`), ajustes de tipagem TypeScript e organização das etapas de configuração e entrega do projeto.

Todo o código sugerido foi analisado, adaptado e validado manualmente pela equipe.

## 🚧 Maiores dificuldades encontradas

- **Extensão da autenticação nativa do Strapi com TypeScript:** Interceptar o endpoint de registro do plugin `users-permissions` sem que a validação nativa rejeitasse campos customizados (`tipoPerfil` e `emailProdutor`) e realizar a vinculação da role e da relação produtor logo após a criação do usuário.
- **Compartilhamento e isolamento de dados por papel:** Modelar a lógica nos controllers para que um Vaqueiro pudesse consultar e cadastrar animais e produções de leite vinculados ao Produtor responsável, mantendo o isolamento entre propriedades de produtores distintos.
- **Sincronização do ambiente de desenvolvimento da equipe:** Como o Strapi armazena roles, permissões e dados localmente no SQLite (`backend/.tmp/data.db`) e no `.env`, foi necessário alinhar a configuração inicial entre os notebooks da dupla para manter o ambiente consistente.

## ⚠️ Limitações conhecidas

- O projeto foi desenvolvido e testado em ambiente local (localhost) utilizando SQLite, não possuindo deploy em produção configurado.
- O envio de e-mail para recuperação de senha e confirmação de conta do Strapi não está integrado a um servidor SMTP externo.
- Um vaqueiro é vinculado a apenas um produtor responsável no momento do cadastro, não havendo interface para transferência de vínculo entre produtores posteriormente.

## 🖥️ Tecnologias e bibliotecas utilizadas

**Back-end:**

- Node.js & TypeScript
- Strapi (Headless CMS e API REST)
- Plugin `users-permissions` (autenticação JWT e controle de acesso baseado em Roles)
- SQLite (`better-sqlite3` / armazenamento local em `backend/.tmp/data.db`)

**Front-end:**

- HTML5, CSS3 e TypeScript
- Vite (bundler e servidor de desenvolvimento)
- Axios (consumo da API REST e interceptadores de autenticação)

**Versionamento e Ferramentas:**

- Git e GitHub (fluxo de branches e Pull Requests)
