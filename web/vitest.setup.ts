import "@testing-library/jest-dom/vitest";

// jsdom não implementa elementFromPoint; o react-big-calendar usa isso
// pra detectar seleção de células do calendário, e a exceção não tratada
// faz o vitest sair com código de erro mesmo com todos os testes passando.
if (!document.elementFromPoint) {
  document.elementFromPoint = () => null;
}
