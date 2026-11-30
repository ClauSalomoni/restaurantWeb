// Transforma um Date em texto '2024-10-18', que é o formato que o backend espera.
// Não usamos o toISOString() porque ele converte para UTC e, à noite no Brasil,
// pode mudar o dia (ex: sexta 22h vira sábado 01h em UTC).
export const formatarDataISO = (data) => {
  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, "0");
  const dia = String(data.getDate()).padStart(2, "0");

  return `${ano}-${mes}-${dia}`;
};

// Transforma '2024-10-19' em 'sábado, 19 de outubro de 2024'
export const formatarDataPorExtenso = (dataISO) => {
  return new Date(`${dataISO}T00:00:00`).toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};
