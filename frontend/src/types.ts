export type CategoriaAnimal = "vaca" | "bezerro" | "garrote" | "novilho";
export type SexoAnimal = "femea" | "macho";
export type MotivoInativacao = "venda" | "morte" | "descarte";

export interface Animal {
  id: number;
  documentId: string;
  nome: string;
  brinco: string | null;
  categoria: CategoriaAnimal | null;
  sexo: SexoAnimal | null;
  dataNascimento: string | null;
  ativo: boolean;
  motivoInativacao: MotivoInativacao | null;
}

export interface AnimalPayload {
  nome: string;
  brinco: string | null;
  categoria: CategoriaAnimal;
  sexo: SexoAnimal;
  dataNascimento: string;
  ativo?: boolean;
  motivoInativacao?: MotivoInativacao | null;
}

export interface RegistroProducao {
  id: number;
  documentId: string;
  data: string;
  volumeLitros: number;
  animal?: Animal | null;
}

export interface Resposta<T> {
  data: T;
}

export type Papel = "produtor" | "vaqueiro" | (string & {});

export interface PapelUsuario {
  id: number;
  documentId?: string;
  name: string;
  type: string;
  description?: string | null;
}

export interface Usuario {
  id: number;
  documentId?: string;
  username: string;
  email: string;
  provider?: string;
  confirmed?: boolean;
  blocked?: boolean;
  role?: PapelUsuario | null;
  createdAt?: string;
  produtor?: ProdutorVinculado | null;
}

export interface AuthResposta {
  jwt: string;
  user: Usuario;
}

export interface RespostaLista<T> {
  data: T[];
  meta: {
    pagination: {
      page: number;
      pageSize: number;
      pageCount: number;
      total: number;
    };
  };
}

export interface ProdutorVinculado {
  id: number;
  documentId?: string;
  username: string;
  email: string;
}
