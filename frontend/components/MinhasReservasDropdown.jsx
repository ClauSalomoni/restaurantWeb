import { useState } from "react";
import { Calendar, ChevronDown, Clock } from "lucide-react";
import { api } from "../src/services/api";

// Texto e cor de cada status que vem do backend
const STATUS = {
  CONFIRMED: { texto: "Confirmada", cor: "text-green-600" },
  CANCELLED: { texto: "Cancelada", cor: "text-red-500" },
  COMPLETED: { texto: "Concluída", cor: "text-gray-500" },
};

export const MinhasReservasDropdown = () => {
  const [aberto, setAberto] = useState(false);
  const [reservas, setReservas] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchReservas = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/reservas/minhas");
      setReservas(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Erro ao carregar reservas:", err);
      setError(err.response?.data?.error || "Erro ao carregar suas reservas.");
    } finally {
      setLoading(false);
    }
  };

  const handleAbrirFechar = () => {
    // Busca as reservas toda vez que o menu abre, para mostrar sempre a lista atualizada
    if (!aberto) {
      fetchReservas();
    }
    setAberto(!aberto);
  };

  const handleCancelar = async (id) => {
    if (!confirm("Tem certeza que deseja cancelar esta reserva?")) return;

    try {
      await api.patch(`/reservas/${id}/cancelar`);
      fetchReservas();
    } catch (err) {
      alert(err.response?.data?.error || "Erro ao cancelar reserva.");
    }
  };

  return (
    <div className="relative">
      <button
        onClick={handleAbrirFechar}
        className="flex flex-row items-center gap-2 cursor-pointer"
      >
        <Calendar />
        <p className="font-['coolvetica']">Minhas reservas</p>
        <ChevronDown size={16} className={aberto ? "rotate-180 transition-transform" : "transition-transform"} />
      </button>

      {aberto && (
        <div className="absolute right-0 top-10 w-96 bg-white border border-[#C8C5CA] shadow-xl p-4 animate-fade-in">
          <p className="font-mono text-xs text-[#A23E18] mb-3">MINHAS RESERVAS</p>

          {loading && <p className="font-['coolvetica'] text-sm">Carregando...</p>}

          {error && <p className="text-sm text-red-500 font-serif">{error}</p>}

          {!loading && !error && reservas.length === 0 && (
            <p className="font-['coolvetica'] text-sm text-gray-500">Você ainda não fez nenhuma reserva.</p>
          )}

          {!loading && !error && (
            <ul className="flex flex-col max-h-96 overflow-y-auto divide-y divide-[#C8C5CA]">
              {reservas.map((reserva) => {
                const data = new Date(reserva.data);
                const status = STATUS[reserva.status];
                // Só dá pra cancelar reserva confirmada que ainda não aconteceu
                const podeCancelar = reserva.status === "CONFIRMED" && data > new Date();

                return (
                  <li key={reserva.id} className="flex flex-row justify-between items-center py-3">
                    <div>
                      <p className="font-['coolvetica'] first-letter:uppercase">
                        {data.toLocaleDateString("pt-BR", {
                          weekday: "long",
                          day: "2-digit",
                          month: "2-digit",
                          year: "numeric",
                        })}
                      </p>
                      <div className="flex flex-row items-center gap-2 text-xs text-gray-500 mt-1">
                        <Clock size={12} />
                        <code>
                          {data.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })} • Mesa{" "}
                          {reserva.mesa}
                        </code>
                        <code className={status.cor}>• {status.texto}</code>
                      </div>
                    </div>

                    {podeCancelar && (
                      <button
                        onClick={() => handleCancelar(reserva.id)}
                        className="bg-red-600 text-white px-3 py-1 rounded text-xs cursor-pointer hover:opacity-90"
                      >
                        Cancelar
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
};
