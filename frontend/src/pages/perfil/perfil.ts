import { api } from "../../service/api";
import { authService } from "../../service/authService";
import { exigirAutenticacao } from "../../service/guarda";
import { montarMenu } from "../../components/menu";
import type { Usuario } from "../../types";

function pegar<T extends HTMLElement = HTMLElement>(id: string): T {
  const elemento = document.getElementById(id);
  if (!elemento) {
    throw new Error(`Elemento #${id} não encontrado`);
  }
  return elemento as T;
}

function formatarData(iso?: string): string {
  return iso ? new Date(iso).toLocaleDateString("pt-BR") : "-";
}

function nomeDoPapel(): string {
  const papel = authService.obterPapel();
  if (papel === "vaqueiro") {
    return "Vaqueiro";
  }
  if (papel === "produtor") {
    return "Produtor";
  }
  return "Não identificado";
}

function preencher(usuario: Usuario): void {
  pegar("dado-usuario").textContent = usuario.username;
  pegar("dado-email").textContent = usuario.email;
  pegar("dado-tipo").textContent = nomeDoPapel();
  pegar("dado-situacao").textContent = usuario.blocked ? "Bloqueada" : "Ativa";
  pegar("dado-cadastro").textContent = formatarData(usuario.createdAt);

  const produtor = usuario.produtor;
  pegar("cartao-produtor").hidden = !produtor;

  if (produtor) {
    pegar("produtor-nome").textContent = produtor.username;
    pegar("produtor-email").textContent = produtor.email;
  }
}

async function sincronizar(): Promise<void> {
  try {
    const resposta = await api.get<Usuario>("/users/me");
    authService.salvarUsuario(resposta.data);
    preencher(resposta.data);
  } catch {
    const erro = pegar("erro");
    erro.textContent =
      "Não foi possível atualizar os dados do perfil. Verifique se o backend está em execução.";
    erro.hidden = false;
  }
}

function iniciar(): void {
  if (!exigirAutenticacao()) {
    return;
  }

  montarMenu("perfil");
  pegar("papel").textContent = nomeDoPapel();

  const local = authService.obterUsuario();
  if (local) {
    preencher(local);
  }

  void sincronizar();
}

iniciar();
