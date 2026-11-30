import { factories } from "@strapi/strapi";
import { obterDono, pertenceAoDono } from "../../../utils/dono";

const UID = "api::registro-producao.registro-producao";
const UID_ANIMAL = "api::animal.animal";
const MENSAGEM = "Este registro ou animal não pertence à sua fazenda.";

async function animalPermitido(dados: any, idDono: number): Promise<boolean> {
  if (dados?.animal === undefined || dados?.animal === null) {
    return true;
  }
  if (typeof dados.animal !== "string") {
    return false;
  }
  return pertenceAoDono(UID_ANIMAL, dados.animal, idDono);
}

export default factories.createCoreController(UID, ({ strapi }) => ({
  async find(ctx: any) {
    const dono = await obterDono(ctx.state.user.id);

    await this.validateQuery(ctx);
    const consulta: any = await this.sanitizeQuery(ctx);

    const { results, pagination } = await strapi.service(UID).find({
      ...consulta,
      filters: {
        ...(consulta.filters ?? {}),
        produtor: { id: { $eq: dono.id } },
      },
    });

    const limpo = await this.sanitizeOutput(results, ctx);
    return this.transformResponse(limpo, { pagination });
  },

  async create(ctx: any) {
    const dono = await obterDono(ctx.state.user.id);
    const dados = ctx.request.body?.data ?? {};

    if (!(await animalPermitido(dados, dono.id))) {
      return ctx.forbidden(MENSAGEM);
    }

    const criado = await strapi.documents(UID).create({
      data: { ...dados, produtor: dono.documentId },
    });

    const limpo = await this.sanitizeOutput(criado, ctx);
    ctx.status = 201;
    return this.transformResponse(limpo);
  },

  async update(ctx: any) {
    const dono = await obterDono(ctx.state.user.id);

    if (!(await pertenceAoDono(UID, ctx.params.id, dono.id))) {
      return ctx.forbidden(MENSAGEM);
    }

    const dados = ctx.request.body?.data ?? {};
    delete dados.produtor;

    if (!(await animalPermitido(dados, dono.id))) {
      return ctx.forbidden(MENSAGEM);
    }

    return super.update(ctx);
  },

  async delete(ctx: any) {
    const dono = await obterDono(ctx.state.user.id);

    if (!(await pertenceAoDono(UID, ctx.params.id, dono.id))) {
      return ctx.forbidden(MENSAGEM);
    }

    return super.delete(ctx);
  },
}));
