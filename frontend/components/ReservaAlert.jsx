import { Link } from "react-router-dom";

// Faixa no topo do cardápio mostrando para qual reserva o pedido vai
export const ReservaAlert = ({ reservas, reservaSelecionada, onTrocarReserva }) => {
  // Sem reserva não dá para fazer pedido antecipado
  if (!reservaSelecionada) {
    return (
      <div className="flex flex-row justify-between items-center px-7 py-2 bg-[#FFEDE8] border-b border-[#C8C5CA] text-sm">
        <p className="font-coolvetica">
          Para fazer o pedido antecipado você precisa estar logado e ter uma reserva.
        </p>
        <Link to="/" className="font-mono text-[#A23E18] underline">
          Fazer reserva →
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-row justify-between items-center px-7 py-2 bg-[#FFEDE8] border-b border-[#C8C5CA] text-sm">
      <div className="flex flex-row items-center gap-2">
        <span className="w-2 h-2 rounded-full bg-[#A23E18]"></span>
        <p className="font-coolvetica">
          Reserva confirmada: <span className="font-bold">{textoDaReserva(reservaSelecionada)}</span>
        </p>

        {/* Só mostra a escolha se o cliente tiver mais de uma reserva */}
        {reservas.length > 1 && (
          <select
            value={reservaSelecionada.id}
            onChange={(e) => onTrocarReserva(Number(e.target.value))}
            className="ml-3 border border-[#C8C5CA] bg-white rounded px-2 py-1 font-mono text-xs"
          >
            {reservas.map((reserva) => (
              <option key={reserva.id} value={reserva.id}>
                {textoDaReserva(reserva)}
              </option>
            ))}
          </select>
        )}
      </div>
      <Link to="/" className="font-mono text-[#A23E18] underline">
        Alterar mesa & data
      </Link>
    </div>
  );
};

// Ex: 'sex., 04/12 às 19:00 • Mesa 0'
const textoDaReserva = (reserva) => {
  const data = new Date(reserva.data);
  const dia = data.toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit" });
  const hora = data.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  return `${dia} às ${hora} • Mesa ${reserva.mesa}`;
};
