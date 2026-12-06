export interface Item {
  nome: string;
  preco: number;
  quantidade: number;
  editado: boolean;
}

export interface Ambiente {
  id: string;
  nome: string;
  itens: Item[];
}

export interface Produto {
  id: string;
  nome: string;
  preco: number;
}

export interface Usuario {
  id: string;
  email: string;
  aprovado: boolean;
  admin: boolean;
}
