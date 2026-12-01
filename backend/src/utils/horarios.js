// Horários do restaurante, usados pelas reservas e pela impressão.
// O número é o retorno do getDay(): 0 = domingo, 5 = sexta, 6 = sábado

// Horário de início do atendimento
export const HORARIO_INICIO = {
  5: '19:00',
  6: '19:00',
  0: '12:30',
};

// Recebe '2024-10-18' e devolve [começo do dia, fim do dia]
// para buscar as reservas que caem dentro desse dia
export const intervaloDoDia = (data) => {
  const inicio = new Date(`${data}T00:00:00`);
  const fim = new Date(`${data}T23:59:59`);
  return [inicio, fim];
};

// Transforma um Date em '2024-10-18' usando o horário local
export const formatarDataISO = (data) => {
  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const dia = String(data.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
};
