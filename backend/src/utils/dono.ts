export async function obterDono(
  idUsuario: number,
): Promise<{ id: number; documentId: string }> {
  const usuario = await strapi.db
    .query("plugin::users-permissions.user")
    .findOne({
      where: { id: idUsuario },
      populate: ["produtor"],
    });

  const dono = usuario?.produtor ?? usuario;
  return { id: dono.id, documentId: dono.documentId };
}

export async function pertenceAoDono(
  uid: string,
  documentId: string,
  idDono: number,
): Promise<boolean> {
  if (!documentId) {
    return false;
  }

  const item: any = await strapi.documents(uid as any).findOne({
    documentId,
    populate: ["produtor"],
  } as any);

  return item?.produtor?.id === idDono;
}
