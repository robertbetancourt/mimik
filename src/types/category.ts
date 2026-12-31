export type WordDifficulty = "facil" | "normal" | "dificil";

export interface Word {
  id: string;
  texto: string;
  dificultad?: WordDifficulty;
  categoriaId?: string;
  categoriaTitulo?: string;
}

export interface Category {
  id: string;
  titulo: string;
  descripcion: string;
  version: number;
  idioma: string;
  ilustracion: string;
  palabras: Word[];
}
