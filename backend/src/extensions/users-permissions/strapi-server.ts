const PERFIS_PERMITIDOS = ["produtor", "vaqueiro"];

export default (plugin: any) => {
  const authOriginal = plugin.controllers.auth;

  plugin.controllers.auth = ({ strapi }: { strapi: any }) => {
    const auth = authOriginal({ strapi });
    const registrarOriginal = auth.register;

    auth.register = async (ctx: any) => {
      const corpo = ctx.request.body ?? {};
      const tipoPerfil = String(corpo.tipoPerfil ?? "produtor").toLowerCase();
      const emailProdutor = corpo.emailProdutor;

      if (!PERFIS_PERMITIDOS.includes(tipoPerfil)) {
        return ctx.badRequest("Tipo de perfil inválido.");
      }

      let produtor: any = null;

      if (tipoPerfil === "vaqueiro") {
        if (typeof emailProdutor !== "string" || !emailProdutor.trim()) {
          return ctx.badRequest("Informe o e-mail do produtor responsável.");
        }

        produtor = await strapi.db
          .query("plugin::users-permissions.user")
          .findOne({
            where: { email: emailProdutor.trim().toLowerCase() },
            populate: ["role"],
          });

        if (!produtor) {
          return ctx.badRequest("Nenhum produtor encontrado com este e-mail.");
        }

        if (
          produtor.role?.type === "vaqueiro" ||
          produtor.role?.name?.toLowerCase() === "vaqueiro"
        ) {
          return ctx.badRequest(
            "O e-mail informado pertence a um vaqueiro, não a um produtor.",
          );
        }
      }

      delete corpo.tipoPerfil;
      delete corpo.emailProdutor;

      await registrarOriginal(ctx);

      const criado = ctx.body?.user;
      if (!criado?.id) {
        return;
      }

      const papeis = await strapi.db
        .query("plugin::users-permissions.role")
        .findMany();
      const papel = papeis.find(
        (item: any) =>
          item.type?.toLowerCase() === tipoPerfil ||
          item.name?.toLowerCase() === tipoPerfil,
      );

      const dados: Record<string, unknown> = {};
      if (papel) {
        dados.role = papel.id;
      }
      if (produtor) {
        dados.produtor = produtor.id;
      }

      if (Object.keys(dados).length > 0) {
        await strapi.db.query("plugin::users-permissions.user").update({
          where: { id: criado.id },
          data: dados,
        });
      }
    };

    return auth;
  };

  const meOriginal = plugin.controllers.user.me;

  plugin.controllers.user.me = async (ctx: any) => {
    await meOriginal(ctx);

    const autenticado = ctx.state.user;
    if (!autenticado || !ctx.body) {
      return;
    }

    const completo = await strapi.db
      .query("plugin::users-permissions.user")
      .findOne({
        where: { id: autenticado.id },
        populate: ["role", "produtor"],
      });

    ctx.body = {
      ...ctx.body,
      role: completo?.role
        ? {
            id: completo.role.id,
            name: completo.role.name,
            type: completo.role.type,
          }
        : null,
      produtor: completo?.produtor
        ? {
            id: completo.produtor.id,
            documentId: completo.produtor.documentId,
            username: completo.produtor.username,
            email: completo.produtor.email,
          }
        : null,
    };
  };

  return plugin;
};
