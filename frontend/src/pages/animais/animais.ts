import axios from "axios";
import { montarMenu } from "../../components/menu";
import { api } from "../../service/api";
import { authService } from "../../service/authService";
import {
  aplicarPermissoesPorPapel,
  ehProdutor,
  exigirAutenticacao,
} from "../../service/guarda";
import type {
  Animal,
  AnimalPayload,
  CategoriaAnimal,
  MotivoInativacao,
  RespostaLista,
  SexoAnimal,
} from "../../types";

const ROTULO_CATEGORIA: Record<CategoriaAnimal, string> = {
  vaca: "Vaca",
  bezerro: "Bezerro",
  garrote: "Garrote",
  novilho: "Novilho",
};

const ROTULO_SEXO: Record<SexoAnimal, string> = {
  femea: "Fêmea",
  macho: "Macho",
};

let animaisAtivos: Animal[] = [];
let editandoDocumentId: string | null = null;
let inativandoAnimal: Animal | null = null;

function pegar<T extends HTMLElement = HTMLElement>(id: string): T {
  const elemento = document.getElementById(id);
  if (!elemento) {
    throw new Error(`Elemento #${id} não encontrado`);
  }
  return elemento as T;
}

function formatarData(iso: string | null): string {
  if (!iso) return "–";
  const [ano, mes, dia] = iso.split("-");
  if (!ano || !mes || !dia) return iso;
  return `${dia}/${mes}/${ano}`;
}

function aplicarMascaraDataBR(valor: string): string {
  const digitos = valor.replace(/\D/g, "").slice(0, 8);
  if (digitos.length <= 2) return digitos;
  if (digitos.length <= 4) {
    return `${digitos.slice(0, 2)}/${digitos.slice(2)}`;
  }
  return `${digitos.slice(0, 2)}/${digitos.slice(2, 4)}/${digitos.slice(4)}`;
}

function converterDataBRParaISO(dataBR: string): string | null {
  const correspondencia = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(dataBR.trim());
  if (!correspondencia) return null;

  const dia = Number(correspondencia[1]);
  const mes = Number(correspondencia[2]);
  const ano = Number(correspondencia[3]);

  if (ano < 1900 || mes < 1 || mes > 12 || dia < 1 || dia > 31) {
    return null;
  }

  const data = new Date(ano, mes - 1, dia);
  if (
    data.getFullYear() !== ano ||
    data.getMonth() !== mes - 1 ||
    data.getDate() !== dia
  ) {
    return null;
  }

  const agora = new Date();
  const hoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
  if (data > hoje) {
    return null;
  }

  return `${String(ano).padStart(4, "0")}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
}

function mostrarMensagem(tipo: "erro" | "sucesso", texto: string): void {
  const erro = pegar("erro");
  const sucesso = pegar("sucesso");

  erro.hidden = true;
  sucesso.hidden = true;

  if (tipo === "erro") {
    erro.textContent = texto;
    erro.hidden = false;
  } else {
    sucesso.textContent = texto;
    sucesso.hidden = false;
  }
}

function limparMensagens(): void {
  pegar("erro").hidden = true;
  pegar("sucesso").hidden = true;
}

function mostrarErroModal(idElemento: string, texto: string): void {
  const elemento = pegar(idElemento);
  elemento.textContent = texto;
  elemento.hidden = false;
}

function limparErroModal(idElemento: string): void {
  const elemento = pegar(idElemento);
  elemento.textContent = "";
  elemento.hidden = true;
}

function configurarFechamentoModal(
  modal: HTMLDialogElement,
  idsBotoes: string[],
): void {
  idsBotoes.forEach((id) => {
    pegar(id).addEventListener("click", () => modal.close());
  });

  modal.addEventListener("click", (evento) => {
    if (evento.target === modal) {
      modal.close();
    }
  });
}

function fecharMenusAcoes(): void {
  document
    .querySelectorAll<HTMLElement>(".menu-acoes-dropdown")
    .forEach((dropdown) => {
      dropdown.hidden = true;
    });

  document
    .querySelectorAll<HTMLButtonElement>(".btn-mais-acoes")
    .forEach((botao) => {
      botao.setAttribute("aria-expanded", "false");
    });
}

function extrairMensagemErroAnimal(
  error: unknown,
  acao: "salvar" | "inativar",
): string {
  if (!axios.isAxiosError(error)) {
    return "Ocorreu um erro inesperado. Tente novamente.";
  }

  if (!error.response) {
    return "Não foi possível conectar ao servidor. Verifique se o Strapi está em execução.";
  }

  const { status, data } = error.response;
  const payload = data as { error?: { message?: string } } | undefined;
  const mensagem = payload?.error?.message?.toLowerCase() ?? "";

  if (
    mensagem.includes("brinco") ||
    mensagem.includes("unique") ||
    mensagem.includes("already")
  ) {
    return "Já existe um animal cadastrado com este número de brinco.";
  }

  if (status === 401 || status === 403) {
    return "Sem permissão para realizar esta operação no Strapi.";
  }

  return acao === "inativar"
    ? "Não foi possível inativar o animal. Tente novamente."
    : "Não foi possível salvar o animal. Verifique os dados e tente novamente.";
}

function criarIconeLapis(): SVGSVGElement {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("width", "16");
  svg.setAttribute("height", "16");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "2");
  svg.setAttribute("aria-hidden", "true");
  svg.innerHTML =
    '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z"/>';
  return svg;
}

function criarIconeMais(): SVGSVGElement {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("width", "16");
  svg.setAttribute("height", "16");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "currentColor");
  svg.setAttribute("aria-hidden", "true");
  svg.innerHTML =
    '<circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/>';
  return svg;
}

function criarCelulaAcoes(animal: Animal): HTMLTableCellElement {
  const tdAcoes = document.createElement("td");
  tdAcoes.className = "coluna-acoes";

  const divAcoes = document.createElement("div");
  divAcoes.className = "acoes-linha";

  const btnEditar = document.createElement("button");
  btnEditar.type = "button";
  btnEditar.className = "btn-icone";
  btnEditar.title = `Editar ${animal.nome}`;
  btnEditar.setAttribute("aria-label", `Editar ${animal.nome}`);
  btnEditar.appendChild(criarIconeLapis());
  btnEditar.addEventListener("click", () => abrirModalEdicao(animal));

  const menuWrapper = document.createElement("div");
  menuWrapper.className = "menu-acoes";

  const btnMais = document.createElement("button");
  btnMais.type = "button";
  btnMais.className = "btn-icone btn-mais-acoes";
  btnMais.title = `Mais ações para ${animal.nome}`;
  btnMais.setAttribute("aria-label", `Mais ações para ${animal.nome}`);
  btnMais.setAttribute("aria-haspopup", "menu");
  btnMais.setAttribute("aria-expanded", "false");
  btnMais.appendChild(criarIconeMais());

  const dropdown = document.createElement("div");
  dropdown.className = "menu-acoes-dropdown";
  dropdown.setAttribute("role", "menu");
  dropdown.hidden = true;

  const btnInativar = document.createElement("button");
  btnInativar.type = "button";
  btnInativar.className = "menu-acoes-item";
  btnInativar.setAttribute("role", "menuitem");
  btnInativar.textContent = "Inativar animal";
  btnInativar.addEventListener("click", () => {
    fecharMenusAcoes();
    abrirModalInativar(animal);
  });

  btnMais.addEventListener("click", (evento) => {
    evento.stopPropagation();
    const estavaAberto = !dropdown.hidden;
    fecharMenusAcoes();
    dropdown.hidden = estavaAberto;
    btnMais.setAttribute("aria-expanded", String(!estavaAberto));
  });

  dropdown.appendChild(btnInativar);
  menuWrapper.append(btnMais, dropdown);
  divAcoes.append(btnEditar, menuWrapper);
  tdAcoes.appendChild(divAcoes);

  return tdAcoes;
}

function criarLinha(animal: Animal): HTMLTableRowElement {
  const linha = document.createElement("tr");

  const valores = [
    animal.nome,
    animal.brinco?.trim() ? animal.brinco : "–",
    animal.categoria ? ROTULO_CATEGORIA[animal.categoria] : "–",
    animal.sexo ? ROTULO_SEXO[animal.sexo] : "–",
    formatarData(animal.dataNascimento),
  ];

  valores.forEach((valor) => {
    const celula = document.createElement("td");
    celula.textContent = valor;
    linha.appendChild(celula);
  });

  if (ehProdutor()) {
    linha.appendChild(criarCelulaAcoes(animal));
  }
  return linha;
}

function renderizarLista(): void {
  const termo = pegar<HTMLInputElement>("busca").value.trim().toLowerCase();

  const filtrados = termo
    ? animaisAtivos.filter((animal) => {
        const nome = animal.nome.toLowerCase();
        const brinco = (animal.brinco ?? "").toLowerCase();
        return nome.includes(termo) || brinco.includes(termo);
      })
    : animaisAtivos;

  pegar("lista-animais").replaceChildren(...filtrados.map(criarLinha));

  const vazio = pegar("vazio");
  vazio.hidden = filtrados.length > 0;
  vazio.textContent = termo
    ? "Nenhum animal encontrado para a busca informada."
    : "Nenhum animal ativo cadastrado até o momento.";

  pegar("resumo-lista").textContent = `${filtrados.length} animal(is)`;
}

async function carregarAnimais(): Promise<void> {
  try {
    const resposta = await api.get<RespostaLista<Animal>>("/animals", {
      params: {
        "filters[ativo][$eq]": true,
        sort: "nome:asc",
        "pagination[pageSize]": 200,
      },
    });

    animaisAtivos = resposta.data.data;
    renderizarLista();
  } catch {
    mostrarMensagem(
      "erro",
      "Erro ao carregar os animais. Verifique se o Strapi está em execução.",
    );
  }
}

function abrirModalCadastro(): void {
  if (!ehProdutor()) return;
  limparMensagens();
  limparErroModal("erro-modal-animal");
  editandoDocumentId = null;

  pegar<HTMLFormElement>("form-animal").reset();
  pegar("modal-animal-titulo").textContent = "Cadastrar animal";
  pegar("modal-animal-subtitulo").textContent =
    "Preencha com os dados do novo animal.";
  pegar("modal-animal-salvar").textContent = "Cadastrar";

  pegar<HTMLDialogElement>("modal-animal").showModal();
  pegar<HTMLInputElement>("animal-nome").focus();
}

function abrirModalEdicao(animal: Animal): void {
  if (!ehProdutor()) return;
  limparMensagens();
  limparErroModal("erro-modal-animal");
  fecharMenusAcoes();
  editandoDocumentId = animal.documentId;

  pegar("modal-animal-titulo").textContent = "Editar animal";
  pegar("modal-animal-subtitulo").textContent =
    "Atualize as informações cadastrais do animal.";
  pegar("modal-animal-salvar").textContent = "Salvar alterações";

  pegar<HTMLInputElement>("animal-nome").value = animal.nome;
  pegar<HTMLInputElement>("animal-brinco").value = animal.brinco ?? "";
  pegar<HTMLSelectElement>("animal-categoria").value = animal.categoria ?? "";
  pegar<HTMLSelectElement>("animal-sexo").value = animal.sexo ?? "";
  pegar<HTMLInputElement>("animal-nascimento").value = animal.dataNascimento
    ? formatarData(animal.dataNascimento)
    : "";

  pegar<HTMLDialogElement>("modal-animal").showModal();
  pegar<HTMLInputElement>("animal-nome").focus();
}

async function salvarAnimal(evento: SubmitEvent): Promise<void> {
  evento.preventDefault();
  if (!ehProdutor()) return;
  limparErroModal("erro-modal-animal");

  const nome = pegar<HTMLInputElement>("animal-nome").value.trim();
  const brinco = pegar<HTMLInputElement>("animal-brinco").value.trim();
  const categoria = pegar<HTMLSelectElement>("animal-categoria").value as
    | CategoriaAnimal
    | "";
  const sexo = pegar<HTMLSelectElement>("animal-sexo").value as
    | SexoAnimal
    | "";
  const dataNascimentoBR = pegar<HTMLInputElement>("animal-nascimento").value.trim();

  if (!nome || !categoria || !sexo || !dataNascimentoBR) {
    mostrarErroModal(
      "erro-modal-animal",
      "Preencha todos os campos obrigatórios (*).",
    );
    return;
  }

  const dataNascimento = converterDataBRParaISO(dataNascimentoBR);
  if (!dataNascimento) {
    mostrarErroModal(
      "erro-modal-animal",
      "Informe uma data de nascimento válida no formato dd/mm/aaaa.",
    );
    pegar<HTMLInputElement>("animal-nascimento").focus();
    return;
  }

  const dados: AnimalPayload = {
    nome,
    brinco: brinco || null,
    categoria,
    sexo,
    dataNascimento,
  };

  if (!editandoDocumentId) {
    dados.ativo = true;
  }

  const btnSalvar = pegar<HTMLButtonElement>("modal-animal-salvar");
  btnSalvar.disabled = true;

  try {
    if (editandoDocumentId) {
      await api.put(`/animals/${editandoDocumentId}`, { data: dados });
      mostrarMensagem("sucesso", "Animal atualizado com sucesso!");
    } else {
      await api.post("/animals", { data: dados });
      mostrarMensagem("sucesso", "Animal cadastrado com sucesso!");
    }

    pegar<HTMLDialogElement>("modal-animal").close();
    editandoDocumentId = null;
    await carregarAnimais();
  } catch (error: unknown) {
    mostrarErroModal(
      "erro-modal-animal",
      extrairMensagemErroAnimal(error, "salvar"),
    );
  } finally {
    btnSalvar.disabled = false;
  }
}

function abrirModalInativar(animal: Animal): void {
  if (!ehProdutor()) return;
  limparMensagens();
  limparErroModal("erro-modal-inativar");
  inativandoAnimal = animal;

  pegar<HTMLFormElement>("form-inativar").reset();

  const descricao = pegar("modal-inativar-texto");
  const destaque = document.createElement("strong");
  destaque.textContent = animal.brinco?.trim()
    ? `${animal.nome} (Brinco ${animal.brinco})`
    : animal.nome;

  descricao.replaceChildren(
    document.createTextNode("Você está prestes a inativar o animal "),
    destaque,
    document.createTextNode(
      ". Ele não aparecerá mais na listagem de animais, mas seu histórico permanecerá no sistema.",
    ),
  );

  pegar<HTMLDialogElement>("modal-inativar").showModal();
  pegar<HTMLSelectElement>("motivo-inativacao").focus();
}

async function confirmarInativacao(evento: SubmitEvent): Promise<void> {
  evento.preventDefault();
  if (!ehProdutor() || !inativandoAnimal) return;

  limparErroModal("erro-modal-inativar");

  const motivoInativacao = pegar<HTMLSelectElement>("motivo-inativacao")
    .value as MotivoInativacao | "";

  if (!motivoInativacao) {
    mostrarErroModal(
      "erro-modal-inativar",
      "Selecione o motivo da inativação.",
    );
    pegar<HTMLSelectElement>("motivo-inativacao").focus();
    return;
  }

  const btnConfirmar = pegar<HTMLButtonElement>("modal-inativar-confirmar");
  btnConfirmar.disabled = true;

  try {
    await api.put(`/animals/${inativandoAnimal.documentId}`, {
      data: {
        ativo: false,
        motivoInativacao,
      },
    });

    pegar<HTMLDialogElement>("modal-inativar").close();
    inativandoAnimal = null;
    mostrarMensagem("sucesso", "Animal inativado com sucesso!");
    await carregarAnimais();
  } catch (error: unknown) {
    mostrarErroModal(
      "erro-modal-inativar",
      extrairMensagemErroAnimal(error, "inativar"),
    );
  } finally {
    btnConfirmar.disabled = false;
  }
}

function iniciar(): void {
  if (!exigirAutenticacao()) {
    return;
  }

  montarMenu("animais");
  aplicarPermissoesPorPapel();

  const papel = authService.obterPapel();
  pegar("papel").textContent =
    papel === "vaqueiro"
      ? "Vaqueiro"
      : papel === "produtor"
        ? "Produtor"
        : "Papel não identificado";

  pegar<HTMLInputElement>("busca").addEventListener("input", renderizarLista);
  pegar("btn-novo-animal").addEventListener("click", abrirModalCadastro);

  const campoNascimento = pegar<HTMLInputElement>("animal-nascimento");
  campoNascimento.addEventListener("input", () => {
    campoNascimento.value = aplicarMascaraDataBR(campoNascimento.value);
  });

  pegar<HTMLFormElement>("form-animal").addEventListener(
    "submit",
    (evento) => void salvarAnimal(evento),
  );
  pegar<HTMLFormElement>("form-inativar").addEventListener(
    "submit",
    (evento) => void confirmarInativacao(evento),
  );

  configurarFechamentoModal(pegar<HTMLDialogElement>("modal-animal"), [
    "modal-animal-fechar",
    "modal-animal-cancelar",
  ]);
  configurarFechamentoModal(pegar<HTMLDialogElement>("modal-inativar"), [
    "modal-inativar-fechar",
    "modal-inativar-cancelar",
  ]);

  document.addEventListener("click", fecharMenusAcoes);
  document.addEventListener("keydown", (evento) => {
    if (evento.key === "Escape") {
      fecharMenusAcoes();
    }
  });

  void carregarAnimais();
}

iniciar();
