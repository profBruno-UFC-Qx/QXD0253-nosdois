import { api } from "../../../service/api";
import { redirecionarSeAutenticado, ROTAS } from "../../../service/guarda";

redirecionarSeAutenticado(ROTAS.painel);

const formRecuperar = document.getElementById(
  "form-recuperar",
) as HTMLFormElement;
const campoEmail = document.getElementById("campo-email") as HTMLInputElement;
const btnSubmit = document.getElementById("btn-submit") as HTMLButtonElement;
const textoBotao = document.getElementById("texto-btn") as HTMLElement;
const alerta = document.getElementById("alerta-feedback") as HTMLElement;
const estadoFormulario = document.getElementById(
  "estado-formulario",
) as HTMLElement;
const estadoConfirmacao = document.getElementById(
  "estado-confirmacao",
) as HTMLElement;
const emailEnviadoSpan = document.getElementById(
  "email-enviado",
) as HTMLElement;

function exibirAlerta(mensagem: string, tipo: "erro" | "sucesso"): void {
  alerta.textContent = mensagem;
  alerta.className = `alert-box alert-${tipo === "sucesso" ? "success" : "error"}`;
  alerta.classList.remove("hidden");
}

function ocultarAlerta(): void {
  alerta.classList.add("hidden");
}

formRecuperar.addEventListener("submit", async (evento) => {
  evento.preventDefault();
  ocultarAlerta();

  const email = campoEmail.value.trim();

  if (!email) {
    exibirAlerta("Informe o e-mail da sua conta.", "erro");
    campoEmail.focus();
    return;
  }

  const regexEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!regexEmail.test(email)) {
    exibirAlerta("Informe um endereço de e-mail válido.", "erro");
    campoEmail.focus();
    return;
  }

  btnSubmit.disabled = true;
  textoBotao.textContent = "Enviando...";

  try {
    await api.post("/auth/forgot-password", { email });
  } catch {

  } finally {
    btnSubmit.disabled = false;
    textoBotao.textContent = "Enviar link de recuperação";
  }

  emailEnviadoSpan.textContent = email;
  estadoFormulario.hidden = true;
  estadoConfirmacao.hidden = false;
  estadoConfirmacao.removeAttribute("hidden");
});
