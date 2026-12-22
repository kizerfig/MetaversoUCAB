/**
 * Clase base genérica (Programación Genérica + Herencia Paramétrica + Patrón Repository).
 * Define las operaciones CRUD estándar para cualquier entidad <T> persistida en PostgreSQL.
 */
export abstract class RepositorioBase<T, CrearDTO, ActualizarDTO> {
  abstract buscarPorId(id: string): Promise<T | null>;
  abstract listarTodos(): Promise<T[]>;
  abstract crear(datos: CrearDTO): Promise<T>;
  abstract actualizar(id: string, datos: ActualizarDTO): Promise<T>;
  abstract eliminar(id: string): Promise<void>;
}
