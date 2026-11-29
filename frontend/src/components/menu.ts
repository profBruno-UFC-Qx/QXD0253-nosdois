import { authService } from "../service/authService";
import { ROTAS } from "../service/guarda";

export type Pagina = "inicio" | "animais" | "producao" | "historico";

const itens: { id: Pagina; rotulo: string; href: string }[] = [
  { id: "inicio", rotulo: "Início", href: ROTAS.painel },
  { id: "animais", rotulo: "Animais", href: ROTAS.animais },
  { id: "producao", rotulo: "Produção", href: ROTAS.producao },
  { id: "historico", rotulo: "Histórico", href: ROTAS.historico },
];

function montarModalSair(): HTMLDialogElement {
  document.getElementById("modal-sair")?.remove();

  document.body.insertAdjacentHTML(
    "beforeend",
    `
    <dialog class="modal" id="modal-sair" aria-labelledby="modal-sair-titulo">
      <div class="modal-corpo">
        <h2 id="modal-sair-titulo">Sair do sistema?</h2>
        <p>Você precisará entrar novamente para acessar a fazenda.</p>
        <div class="modal-acoes">
          <button type="button" class="btn btn-contorno" id="modal-sair-cancelar">Cancelar</button>
          <button type="button" class="btn" id="modal-sair-confirmar">Sair</button>
        </div>
      </div>
    </dialog>
  `,
  );

  const modal = document.getElementById("modal-sair") as HTMLDialogElement;

  document
    .getElementById("modal-sair-cancelar")
    ?.addEventListener("click", () => modal.close());

  document
    .getElementById("modal-sair-confirmar")
    ?.addEventListener("click", () => {
      authService.logout();
      window.location.href = ROTAS.inicio;
    });

  modal.addEventListener("click", (evento) => {
    if (evento.target === modal) {
      modal.close();
    }
  });

  return modal;
}

export function montarMenu(ativa: Pagina): void {
  const menu = document.getElementById("menu");
  if (!menu) {
    return;
  }

  const links = itens
    .map(
      (item) =>
        `<a class="menu-link${item.id === ativa ? " ativo" : ""}" href="${item.href}">${item.rotulo}</a>`,
    )
    .join("");

  menu.innerHTML = `
    <a class="menu-logo" href="${ROTAS.painel}">Fazenda Digital</a>
    <nav class="menu-links">${links}</nav>
    <div class="menu-rodape">
      <span class="menu-usuario" id="menu-usuario"></span>
      <button type="button" class="btn btn-contorno menu-sair" id="menu-sair">Sair</button>
    </div>
  `;

  const nome = document.getElementById("menu-usuario");
  if (nome) {
    nome.textContent = authService.obterUsuario()?.username ?? "";
  }

  const modalSair = montarModalSair();

  document
    .getElementById("menu-sair")
    ?.addEventListener("click", () => modalSair.showModal());
}
