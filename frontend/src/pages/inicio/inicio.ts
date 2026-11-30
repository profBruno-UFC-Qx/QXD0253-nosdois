import { api } from "../../service/api";
import { authService } from "../../service/authService";
import { exigirAutenticacao } from "../../service/guarda";
import { montarMenu } from "../../components/menu";
import type { Animal, RegistroProducao, RespostaLista } from "../../types";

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
  return `${Number(valor).toLocaleString("pt-BR", { maximumFractionDigits: 2 })} L`;
}

function criarLinha(registro: RegistroProducao): HTMLTableRowElement {
  const linha = document.createElement("tr");
  const valores = [
    formatarData(registro.data),
    registro.animal?.nome ?? "Total do dia",
    formatarLitros(registro.volumeLitros),
  ];

  valores.forEach((valor) => {
    const celula = document.createElement("td");
    celula.textContent = valor;
    linha.appendChild(celula);
  });

  return linha;
}

async function carregarResumo(): Promise<void> {
  const erro = pegar("erro");

  try {
    const [animais, registrosHoje, ultimos] = await Promise.all([
      api.get<RespostaLista<Animal>>("/animals", {
        params: { "filters[ativo][$eq]": true, "pagination[pageSize]": 1 },
      }),
      api.get<RespostaLista<RegistroProducao>>("/registros-producao", {
        params: {
          "filters[data][$eq]": hojeISO(),
          "pagination[pageSize]": 100,
        },
      }),
      api.get<RespostaLista<RegistroProducao>>("/registros-producao", {
        params: {
          populate: "animal",
          sort: "data:desc,createdAt:desc",
          "pagination[pageSize]": 5,
        },
      }),
    ]);

    const litrosHoje = registrosHoje.data.data.reduce(
      (soma, registro) => soma + Number(registro.volumeLitros),
      0,
    );

    pegar("total-animais").textContent = String(
      animais.data.meta.pagination.total,
    );
    pegar("leite-hoje").textContent = formatarLitros(litrosHoje);
    pegar("lancamentos-hoje").textContent = String(
      registrosHoje.data.meta.pagination.total,
    );

    pegar("ultimos").replaceChildren(...ultimos.data.data.map(criarLinha));
    pegar("vazio").hidden = ultimos.data.data.length > 0;
  } catch {
    erro.textContent =
      "Não foi possível carregar os dados. Verifique se o backend está em execução.";
    erro.hidden = false;
  }
}

function iniciar(): void {
  if (!exigirAutenticacao()) {
    return;
  }

  montarMenu("inicio");

  const usuario = authService.obterUsuario();
  pegar("saudacao").textContent = `Olá, ${usuario?.username ?? "produtor"}!`;
  const papel = authService.obterPapel();
  pegar("papel").textContent =
    papel === "vaqueiro"
      ? "Vaqueiro"
      : papel === "produtor"
        ? "Produtor"
        : "Papel não identificado";

  void carregarResumo();
}

iniciar();
