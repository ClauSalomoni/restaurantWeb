import { useState, useEffect } from "react";
import { CalendarDays, Check, Clock } from "lucide-react";
import { api } from "../src/services/api";
import { formatarDataISO, formatarDataPorExtenso } from "../src/utils/formatarData";

// Dias em que o restaurante abre. "somarDias" é quantos dias depois da sexta ele cai.
const DIAS_ABERTOS = [
  { nome: "Sexta-feira", sigla: "SEX", horario: "19h00 às 23h30", somarDias: 0 },
  { nome: "Sábado", sigla: "SÁB", horario: "19h00 às 23h30", somarDias: 1 },
  { nome: "Domingo", sigla: "DOM", horario: "12h30 às 22h00", somarDias: 2 },
];

export const Calendario = ({ diaSelecionado, onSelecionarDia }) => {
  // 0 = este fim de semana, 1 = próximo fim de semana
  const [semanaSelecionada, setSemanaSelecionada] = useState(0);
  // Guarda as vagas de cada dia, ex: { '2024-10-18': 4, '2024-10-19': 5 }
  const [vagas, setVagas] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const dias = montarDiasDoFimDeSemana(semanaSelecionada);
  const diasDaOutraSemana = montarDiasDoFimDeSemana(semanaSelecionada === 0 ? 1 : 0);

  // Sempre que trocar a semana, busca no backend quantas mesas sobram em cada dia
  useEffect(() => {
    const buscarVagas = async () => {
      setLoading(true);
      setError("");
      const resultado = {};

      try {
        for (const dia of montarDiasDoFimDeSemana(semanaSelecionada)) {
          const res = await api.get(`/reservas/disponibilidade/${dia.data}`);
          resultado[dia.data] = res.data.mesasDisponiveis;
        }
        setVagas(resultado);
      } catch (err) {
        console.error("Erro ao buscar disponibilidade:", err);
        setError("Não foi possível carregar as vagas. Verifique se o servidor está rodando.");
      } finally {
        setLoading(false);
      }
    };

    buscarVagas();
  }, [semanaSelecionada]);

  const diasAbertos = dias.filter((dia) => !dia.passou && vagas[dia.data] > 0).length;

  return (
    <div className="flex flex-col bg-white min-w-[65%] shadow-xl p-6 h-fit">
      {/* Título + botões para trocar de fim de semana */}
      <div className="flex flex-row justify-between items-start">
        <div>
          <h2 className="font-coolvetica text-2xl">Selecione o Dia do Fim de Semana</h2>
          <p className="font-coolvetica text-sm text-gray-500">
            Atendimento exclusivo e vagas limitadas de Sexta a Domingo
          </p>
        </div>
        <div className="flex flex-row border border-[#C8C5CA] font-mono text-sm">
          {[0, 1].map((semana) => {
            const diasDoBotao = semana === semanaSelecionada ? dias : diasDaOutraSemana;
            return (
              <button
                key={semana}
                onClick={() => setSemanaSelecionada(semana)}
                className={
                  semanaSelecionada === semana
                    ? "px-3 py-1 bg-[#FFEDE8] text-[#A23E18] cursor-pointer"
                    : "px-3 py-1 text-gray-500 cursor-pointer"
                }
              >
                {diasDoBotao[0].diaMes} - {diasDoBotao[2].diaMes}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-row justify-between items-center mt-6 mb-3 font-mono text-xs text-[#A23E18]">
        <div className="flex flex-row items-center gap-2">
          <CalendarDays size={16} />
          <p className="uppercase">
            {semanaSelecionada === 0 ? "Este fim de semana" : "Próximo fim de semana"} •{" "}
            {dias[0].mesAno}
          </p>
        </div>
        <code className="bg-[#F1F1EE] text-gray-600 px-2 py-1">{diasAbertos} dias abertos</code>
      </div>

      {error && <p className="text-sm text-red-500 font-serif mb-3">{error}</p>}

      {/* Lista com sexta, sábado e domingo */}
      <div className="flex flex-col gap-3">
        {dias.map((dia) => {
          const vagasDoDia = vagas[dia.data];
          const selecionado = diaSelecionado?.data === dia.data;
          // Sem número de vagas (ex: erro ao buscar), o dia também fica bloqueado
          const indisponivel = loading || dia.passou || vagasDoDia === undefined || vagasDoDia === 0;

          let estiloDoCard = "border-[#C8C5CA]";
          if (selecionado) estiloDoCard = "border-[#A23E18] bg-[#FFF1EC]";
          if (indisponivel && !selecionado) estiloDoCard = "border-[#C8C5CA] opacity-50";

          return (
            <div
              key={dia.data}
              className={`flex flex-row items-center justify-between border p-3 transition-colors duration-200 ${estiloDoCard}`}
            >
              <div className="flex flex-row items-center gap-4">
                <div
                  className={
                    selecionado
                      ? "flex flex-col items-center w-12 py-1 bg-[#A23E18] text-white"
                      : "flex flex-col items-center w-12 py-1 bg-[#F1F1EE]"
                  }
                >
                  <span className="font-mono text-xs">{dia.sigla}</span>
                  <span className="font-coolvetica text-xl">{dia.diaDoMes}</span>
                </div>

                <div>
                  <div className="flex flex-row items-center gap-2">
                    <p className="font-coolvetica text-xl">{dia.nome}</p>
                    <code className="text-sm text-gray-500">• {dia.diaDoMes} {dia.mes}</code>
                    {!dia.passou && vagasDoDia > 0 && vagasDoDia <= 5 && (
                      <code className="bg-[#FFDBCF] text-[#A23E18] text-xs px-1">POUCAS VAGAS</code>
                    )}
                  </div>
                  <div className="flex flex-row items-center gap-2 text-sm text-gray-500 mt-1">
                    <Clock size={14} />
                    <code>{dia.horario}</code>
                    <code className="text-[#A23E18]">• {textoDasVagas(dia, vagasDoDia, loading, error)}</code>
                  </div>
                </div>
              </div>

              {selecionado ? (
                <div className="flex flex-row items-center gap-3">
                  <code className="text-xs text-[#A23E18]">ATIVO NO PAINEL</code>
                  <Check size={28} className="bg-[#A23E18] text-white p-1 rounded" />
                </div>
              ) : (
                <button
                  disabled={indisponivel}
                  onClick={() => onSelecionarDia(dia)}
                  className="font-mono text-sm bg-[#F1F1EE] px-3 py-2 cursor-pointer disabled:cursor-not-allowed"
                >
                  Selecionar Dia
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Legenda */}
      <div className="flex flex-row justify-between items-center mt-4 font-mono text-xs">
        <div className="flex flex-row gap-4">
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 bg-[#A23E18]"></span> Data Ativa
          </span>
          <span className="flex items-center gap-1 text-gray-500">
            <span className="w-3 h-3 bg-[#F1F1EE]"></span> Disponível
          </span>
        </div>
        <p>
          Data Selecionada:{" "}
          <span className="first-letter:uppercase inline-block">
            {diaSelecionado ? formatarDataPorExtenso(diaSelecionado.data) : "nenhuma"}
          </span>
        </p>
      </div>
    </div>
  );
};

// Texto que aparece ao lado do horário de cada dia
const textoDasVagas = (dia, vagasDoDia, loading, error) => {
  if (dia.passou) return "Encerrado";
  if (error) return "vagas indisponíveis";
  if (loading || vagasDoDia === undefined) return "carregando...";
  if (vagasDoDia === 0) return "Esgotado";
  return `${vagasDoDia} mesas disponíveis`;
};

// Monta os 3 dias (sexta, sábado e domingo) de um fim de semana
// indiceSemana: 0 = este fim de semana, 1 = o próximo
const montarDiasDoFimDeSemana = (indiceSemana) => {
  const sexta = getProximasDuasSextas()[indiceSemana];
  const hoje = formatarDataISO(new Date());

  return DIAS_ABERTOS.map((diaAberto) => {
    const data = new Date(sexta);
    data.setDate(sexta.getDate() + diaAberto.somarDias);

    return {
      ...diaAberto,
      data: formatarDataISO(data), // '2024-10-18'
      diaDoMes: data.getDate(), // 18
      mes: data.toLocaleDateString("pt-BR", { month: "long" }), // 'outubro'
      mesAno: data.toLocaleDateString("pt-BR", { month: "long", year: "numeric" }), // 'outubro de 2024'
      diaMes: data.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }), // '18/10'
      passou: formatarDataISO(data) < hoje, // dá pra comparar texto porque o formato é AAAA-MM-DD
    };
  });
};

const getProximasDuasSextas = () => {
  const hoje = new Date();
  const diaSemana = hoje.getDay();

  let diasParaSexta = (5 - diaSemana + 7) % 7;

  // Se hoje é sábado ou domingo, o fim de semana atual ainda está aberto,
  // então voltamos para a sexta que acabou de passar
  if (diaSemana === 6) diasParaSexta = -1;
  if (diaSemana === 0) diasParaSexta = -2;

  const primeiraSexta = new Date(hoje);
  primeiraSexta.setDate(hoje.getDate() + diasParaSexta);

  const segundaSexta = new Date(primeiraSexta);
  segundaSexta.setDate(primeiraSexta.getDate() + 7);

  return [primeiraSexta, segundaSexta];
};
