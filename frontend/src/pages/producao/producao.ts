import { api } from "../../service/api";
import { authService } from "../../service/authService";
import {
  aplicarPermissoesPorPapel,
  ehProdutor,
  exigirAutenticacao,
} from "../../service/guarda";
import { montarMenu } from "../../components/menu";
import type { Animal, RegistroProducao, RespostaLista } from "../../types";

let editandoDocumentId: string | null = null;
let excluindoDocumentId: string | null = null;

function pegar<T extends HTMLElement = HTMLElement>(id: string): T {
  const elemento = document.getElementById(id);
  if (!elemento) {
    throw new Error(`Elemento #${id} não encontrado`);
  }
  return elemento as T;
}

function hojeISO(): string {
  const agora = new Date();
  const mes = String(agora.getMonth() + 1).padStart(2, "0");
  const dia = String(agora.getDate()).padStart(2, "0");
  return `${agora.getFullYear()}-${mes}-${dia}`;
}

function formatarData(iso: string): string {
  const [ano, mes, dia] = iso.split("-");
  return `${dia}/${mes}/${ano}`;
}

function formatarLitros(valor: number): string {
  return `${Number(valor).toLocaleString("pt-BR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 2,
  })} L`;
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

async function carregarAnimaisSelect(): Promise<void> {
  const select = pegar<HTMLSelectElement>("animal");

  try {
    const resposta = await api.get<RespostaLista<Animal>>("/animals", {
      params: {
        "filters[ativo][$eq]": true,
        sort: "nome:asc",
        "pagination[pageSize]": 200,
      },
    });

    resposta.data.data.forEach((animal) => {
      const option = document.createElement("option");
      option.value = animal.documentId;
      option.textContent = animal.brinco
        ? `${animal.nome} (Brinco: ${animal.brinco})`
        : animal.nome;
      select.appendChild(option);
    });
  } catch {
    mostrarMensagem("erro", "Não foi possível carregar a lista de animais.");
  }
}

function criarLinha(registro: RegistroProducao): HTMLTableRowElement {
  const linha = document.createElement("tr");

  const tdData = document.createElement("td");
  tdData.textContent = formatarData(registro.data);

  const tdAnimal = document.createElement("td");
  tdAnimal.textContent = registro.animal?.nome ?? "Total do dia";

  const tdLitros = document.createElement("td");
  tdLitros.textContent = formatarLitros(registro.volumeLitros);

  linha.append(tdData, tdAnimal, tdLitros);

  if (ehProdutor()) {
    const tdAcoes = document.createElement("td");
    const divAcoes = document.createElement("div");
    divAcoes.className = "acoes-linha";

    const btnEditar = document.createElement("button");
    btnEditar.type = "button";
    btnEditar.className = "btn btn-contorno btn-pequeno";
    btnEditar.textContent = "Editar";
    btnEditar.addEventListener("click", () => iniciarEdicao(registro));

    const btnExcluir = document.createElement("button");
    btnExcluir.type = "button";
    btnExcluir.className = "btn btn-contorno btn-pequeno";
    btnExcluir.textContent = "Excluir";
    btnExcluir.addEventListener("click", () => abrirModalExcluir(registro));

    divAcoes.append(btnEditar, btnExcluir);
    tdAcoes.appendChild(divAcoes);
    linha.appendChild(tdAcoes);
  }

  return linha;
}

async function carregarRegistros(): Promise<void> {
  try {
    const resposta = await api.get<RespostaLista<RegistroProducao>>(
      "/registros-producao",
      {
        params: {
          populate: "animal",
          sort: "data:desc,createdAt:desc",
          "pagination[pageSize]": 50,
        },
      },
    );

    const lista = resposta.data.data;
    pegar("lista-producao").replaceChildren(...lista.map(criarLinha));
    pegar("vazio").hidden = lista.length > 0;
    pegar("resumo-lista").textContent = `${lista.length} registro(s)`;
  } catch {
    mostrarMensagem(
      "erro",
      "Erro ao carregar os lançamentos. Verifique o Strapi.",
    );
  }
}

function iniciarEdicao(registro: RegistroProducao): void {
  limparMensagens();
  editandoDocumentId = registro.documentId;

  pegar("form-titulo").textContent = "Editando lançamento";
  pegar("btn-salvar").textContent = "Atualizar lançamento";
  pegar("btn-cancelar-edicao").hidden = false;

  pegar<HTMLSelectElement>("animal").value = registro.animal?.documentId ?? "";
  pegar<HTMLInputElement>("data").value = registro.data;
  pegar<HTMLInputElement>("litros").value = String(registro.volumeLitros);

  pegar<HTMLInputElement>("litros").focus();
}

function cancelarEdicao(): void {
  editandoDocumentId = null;
  pegar("form-titulo").textContent = "Novo lançamento";
  pegar("btn-salvar").textContent = "Salvar lançamento";
  pegar("btn-cancelar-edicao").hidden = true;

  pegar<HTMLFormElement>("form-producao").reset();
  pegar<HTMLInputElement>("data").value = hojeISO();
}

async function salvarProducao(evento: SubmitEvent): Promise<void> {
  evento.preventDefault();
  limparMensagens();

  const animalDocId = pegar<HTMLSelectElement>("animal").value;
  const data = pegar<HTMLInputElement>("data").value;
  const volumeLitros = Number(pegar<HTMLInputElement>("litros").value);

  if (!animalDocId) {
    mostrarMensagem("erro", "Selecione um animal para registrar a produção.");
    pegar<HTMLSelectElement>("animal").focus();
    return;
  }

  if (!data || Number.isNaN(volumeLitros) || volumeLitros <= 0) {
    mostrarMensagem(
      "erro",
      "Informe uma data válida e litros maiores que zero.",
    );
    return;
  }

  const payload = {
    data: {
      data,
      volumeLitros,
      animal: animalDocId ? animalDocId : null,
    },
  };

  const btnSalvar = pegar<HTMLButtonElement>("btn-salvar");
  btnSalvar.disabled = true;

  try {
    if (editandoDocumentId) {
      await api.put(`/registros-producao/${editandoDocumentId}`, payload);
      mostrarMensagem("sucesso", "Lançamento atualizado com sucesso!");
    } else {
      await api.post("/registros-producao", payload);
      mostrarMensagem("sucesso", "Produção registrada com sucesso!");
    }

    cancelarEdicao();
    await carregarRegistros();
  } catch {
    mostrarMensagem(
      "erro",
      "Não foi possível salvar. Verifique as permissões no Strapi.",
    );
  } finally {
    btnSalvar.disabled = false;
  }
}

function abrirModalExcluir(registro: RegistroProducao): void {
  excluindoDocumentId = registro.documentId;
  const nomeAnimal = registro.animal?.nome ?? "Total do dia";
  pegar("modal-excluir-texto").textContent =
    `Deseja excluir o lançamento de ${formatarLitros(registro.volumeLitros)} (${nomeAnimal}) do dia ${formatarData(registro.data)}?`;

  pegar<HTMLDialogElement>("modal-excluir").showModal();
}

async function confirmarExclusao(): Promise<void> {
  if (!excluindoDocumentId) return;

  const modal = pegar<HTMLDialogElement>("modal-excluir");

  try {
    await api.delete(`/registros-producao/${excluindoDocumentId}`);
    modal.close();
    excluindoDocumentId = null;

    if (editandoDocumentId) {
      cancelarEdicao();
    }

    mostrarMensagem("sucesso", "Lançamento excluído com sucesso!");
    await carregarRegistros();
  } catch {
    modal.close();
    mostrarMensagem("erro", "Erro ao excluir o lançamento.");
  }
}

function iniciar(): void {
  if (!exigirAutenticacao()) {
    return;
  }

  montarMenu("producao");
  aplicarPermissoesPorPapel();

  const papel = authService.obterPapel();
  pegar("papel").textContent =
    papel === "vaqueiro"
      ? "Vaqueiro"
      : papel === "produtor"
        ? "Produtor"
        : "Papel não identificado";

  pegar<HTMLInputElement>("data").value = hojeISO();

  pegar<HTMLFormElement>("form-producao").addEventListener(
    "submit",
    (e) => void salvarProducao(e),
  );
  pegar("btn-cancelar-edicao").addEventListener("click", cancelarEdicao);

  const modal = pegar<HTMLDialogElement>("modal-excluir");
  pegar("modal-excluir-cancelar").addEventListener("click", () =>
    modal.close(),
  );
  pegar("modal-excluir-confirmar").addEventListener(
    "click",
    () => void confirmarExclusao(),
  );

  void carregarAnimaisSelect();
  void carregarRegistros();
}

iniciar();
