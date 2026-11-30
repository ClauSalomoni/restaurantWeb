import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, CircleCheck, Clock, ShieldAlert } from "lucide-react";
import { api } from "../src/services/api";
import { formatarDataPorExtenso } from "../src/utils/formatarData";

const ITENS_INCLUSOS = [
  "Recepção e boas-vindas do chef",
  "Mesa garantida durante todo o serviço",
  "Sem taxa de reserva antecipada",
];

export const ConfirmarReservaModal = ({ diaSelecionado }) => {
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleConfirmar = async () => {
    setError("");

    // Para reservar precisa estar logado (o token é enviado pelo api.js)
    if (!localStorage.getItem("@Restaurante:token")) {
      setError("Entre na sua conta para fazer a reserva.");
      return;
    }

    setLoading(true);
    try {
      const res = await api.post("/reservas", { data: diaSelecionado.data });
      alert(`Reserva confirmada! Sua mesa é a número ${res.data.reserva.mesa}.`);
      navigate("/cardapio");
    } catch (err) {
      setError(err.response?.data?.error || "Erro ao confirmar a reserva.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col bg-white shadow-xl p-6 w-[33%] h-fit">
      <div className="flex flex-row justify-between items-center font-mono text-xs">
        <p className="text-[#A23E18]">EXPERIÊNCIA COMPLETA</p>
        <code className="bg-[#F1F1EE] px-2 py-1">TURNO ÚNICO & MESA FIXA</code>
      </div>

      <h2 className="font-coolvetica text-2xl mt-2">Reserva Exclusiva de Mesa</h2>
      <p className="font-coolvetica text-sm text-gray-500 mt-1">
        A mesa é reservada com exclusividade para você e seus convidados durante toda a noite,
        sem limite de permanência ou pressa de turno.
      </p>

      {/* Resumo do dia escolhido */}
      <div className="bg-[#F1F1EE] p-4 mt-5">
        <p className="font-mono text-xs text-gray-500">RECAPITULATIVO DA DATA</p>
        {diaSelecionado ? (
          <>
            <p className="font-coolvetica text-xl mt-2 first-letter:uppercase">
              {formatarDataPorExtenso(diaSelecionado.data)}
            </p>
            <div className="flex flex-row items-center gap-2 text-sm text-gray-600 mt-1">
              <Clock size={14} />
              <p>
                Atendimento: <span className="text-[#A23E18]">{diaSelecionado.horario}</span>
              </p>
            </div>
          </>
        ) : (
          <p className="font-coolvetica text-gray-500 mt-2">Nenhum dia selecionado ainda.</p>
        )}
      </div>

      <p className="font-mono text-xs text-gray-500 mt-5">INCLUSO NA RESERVA</p>
      <ul className="flex flex-col gap-2 mt-2">
        {ITENS_INCLUSOS.map((item) => (
          <li key={item} className="flex flex-row items-center gap-2 text-sm">
            <CircleCheck size={16} color="#A23E18" />
            {item}
          </li>
        ))}
      </ul>

      <div className="flex flex-row gap-2 bg-[#F1F1EE] p-3 mt-5 text-xs text-gray-600">
        <ShieldAlert size={18} color="#A23E18" className="shrink-0" />
        <p>
          <span className="font-bold">Tolerância de 15 minutos.</span> Cancelamento gratuito até 24h de
          antecedência.
        </p>
      </div>

      {error && <p className="text-sm text-red-500 text-center font-serif mt-4">{error}</p>}

      <button
        onClick={handleConfirmar}
        disabled={!diaSelecionado || loading}
        className="flex flex-row bg-[#A23E18] rounded h-12 justify-center items-center text-white gap-3 mt-5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <p className="font-coolvetica text-xl">
          {loading ? "Reservando..." : "Avançar para Cardápio Antecipado"}
        </p>
        <ArrowRight />
      </button>
    </div>
  );
};
