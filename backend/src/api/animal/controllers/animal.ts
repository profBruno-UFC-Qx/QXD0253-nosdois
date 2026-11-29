import { factories } from "@strapi/strapi";
import { obterDono } from "../../../utils/dono";

export default factories.createCoreController(
  "api::animal.animal",
  ({ strapi }) => ({
    async find(ctx: any) {
      const dono = await obterDono(ctx.state.user.id);

      await this.validateQuery(ctx);
      const consulta: any = await this.sanitizeQuery(ctx);

      const { results, pagination } = await strapi
        .service("api::animal.animal")
        .find({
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

      const criado = await strapi.documents("api::animal.animal").create({
        data: { ...dados, produtor: dono.documentId },
      });

      const limpo = await this.sanitizeOutput(criado, ctx);
      ctx.status = 201;
      return this.transformResponse(limpo);
    },
  }),
);
