import { backend } from '@/db/backend';

export const listarPropriedades = () => backend().listarPropriedades();
export const buscarPropriedade = (id: number) => backend().buscarPropriedade(id);
export const criarPropriedade = (nome: string) => backend().criarPropriedade(nome);
