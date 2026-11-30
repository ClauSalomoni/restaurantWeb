import { useState, useEffect } from "react";
import { Header } from "../../components/Header";
import { ReservaAlert } from "../../components/ReservaAlert";
import { ProductBox } from "../../components/ProductBox";
import CarrinhoModal from "../../components/CarrinhoModal";
import { api } from "../services/api";

const CATEGORIES = [
  { id: "todos", label: "Todos" },
  { id: "ENTRADA", label: "Entradas" },
  { id: "PRATO_PRINCIPAL", label: "Pratos Principais" },
  { id: "SOBREMESA", label: "Sobremesas" },
];

export const Cardapio = () => {
  // Reservas futuras e confirmadas do cliente (o pedido antecipado vai para uma delas)
  const [reservas, setReservas] = useState([]);
  const [reservaSelecionadaId, setReservaSelecionadaId] = useState(null);
  const [categorySelected, setCategorySelected] = useState("todos");
  const [cardapioItems, setCardapioItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const [itensPedido, setItensPedido] = useState([[], 0]);

  const receberPedido = (pedido) => {
    const arrayItens = itensPedido[0];
    let valorTotal = 0;

    console.log(pedido);

    const indexExistente = arrayItens.findIndex(
      (item) => item.id === pedido.id,
    );

    if (indexExistente !== -1) {
      pedido.qtd === 0
        ? arrayItens.splice(indexExistente, 1)
        : (arrayItens[indexExistente] = pedido);

      console.log(arrayItens);
    } else {
      arrayItens.push(pedido);
      console.log(arrayItens);
    }

    for (const item of arrayItens) {
      valorTotal += Number((Number(item.preco) * Number(item.qtd)).toFixed(2));
    }

    setItensPedido([[...arrayItens], valorTotal]);
  };

  const alterarQtdItemPedido = (idItem, qtd) => {
    const arrayItens = itensPedido[0];
    let valorTotal = 0;

    const item = arrayItens.find((item) => item.id == idItem);

    item.qtd = qtd;

    if(item.qtd === 0){
      arrayItens.splice(arrayItens.findIndex((x) => x.id == idItem), 1)
    }

    console.log(arrayItens);

    for (const item of arrayItens) {
      valorTotal += Number((Number(item.preco) * Number(item.qtd)).toFixed(2));
    }
    setItensPedido([[...arrayItens], valorTotal]);
  };

  useEffect(() => {
    api
      .get("/cardapio")
      .then((res) => {
        // Validação garantindo ARRAY
        if (Array.isArray(res.data)) {
          setCardapioItems(res.data);
          console.log(res.data);
        } else {
          console.error("Servidor retornou um formato inesperado:", res.data);
          setCardapioItems([]);
        }
      })
      .catch((err) => {
        console.error("Erro ao carregar o cardápio via Axios:", err.message);
        setCardapioItems([]);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  // Busca as reservas do cliente. Roda ao abrir a página e de novo quando ele faz login/logout.
  useEffect(() => {
    const carregarReservas = () => {
      api
        .get("/reservas/minhas")
        .then((res) => {
          const agora = new Date();
          const proximas = res.data
            .filter((reserva) => reserva.status === "CONFIRMED" && new Date(reserva.data) > agora)
            .sort((a, b) => new Date(a.data) - new Date(b.data)); // a mais próxima primeiro
          setReservas(proximas);
        })
        .catch(() => setReservas([])); // ex: não está logado
    };

    carregarReservas();
    window.addEventListener("auth-change", carregarReservas);
    return () => window.removeEventListener("auth-change", carregarReservas);
  }, []);

  // Se o cliente não escolheu nenhuma, usa a reserva mais próxima
  const reservaSelecionada =
    reservas.find((reserva) => reserva.id === reservaSelecionadaId) || reservas[0];

  // Envia o pedido para o backend. Devolve true se deu certo (o carrinho usa isso para limpar as observações)
  const confirmarPedido = async (observacoes) => {
    if (!reservaSelecionada) {
      alert("Para fazer o pedido antecipado você precisa estar logado e ter uma reserva.");
      return false;
    }

    try {
      const res = await api.post("/pedidos", {
        reservationId: reservaSelecionada.id,
        itens: itensPedido[0].map((item) => ({ menuItemId: item.id, quantidade: item.qtd })),
        observacoes,
      });

      setItensPedido([[], 0]); // esvazia o carrinho
      alert(`Pedido #${res.data.pedido.id} confirmado! Ele estará pronto na sua reserva.`);
      return true;
    } catch (err) {
      alert(err.response?.data?.error || "Erro ao confirmar o pedido.");
      return false;
    }
  };

  // Garantindo ARRAY
  const safeItems = Array.isArray(cardapioItems) ? cardapioItems : [];

  const filteredItems =
    categorySelected === "todos"
      ? safeItems
      : safeItems.filter((item) => item.category === categorySelected);

  return (
    <div className="flex flex-col min-h-screen w-full bg-[#fff7ff]">
      <Header qtdItens={itensPedido[0].length} valor={itensPedido[1]} />
      <main className="flex flex-col">
        <ReservaAlert
          reservas={reservas}
          reservaSelecionada={reservaSelecionada}
          onTrocarReserva={setReservaSelecionadaId}
        />

        <div className="m-7">
          <h1 className="font-['coolvetica'] text-4xl">Cardápio Antecipado</h1>
          <p className="font-['coolvetica'] mt-3">
            Escolha entre os deliciosos itens de nosso cardápio que são
            preparados com todo o cuidado e carinho
          </p>
        </div>

        {/* Abas de Categoria */}
        <div className="m-7 border-b-2 border-[#C8C5CA]">
          <ul className="flex flex-row gap-5 mb-2">
            {CATEGORIES.map((cat) => (
              <li
                key={cat.id}
                className={
                  categorySelected === cat.id
                    ? "font-['coolvetica'] justify-center text-white bg-[#303033] p-2 rounded cursor-pointer"
                    : "font-['coolvetica'] justify-center p-2 rounded cursor-pointer"
                }
                onClick={() => setCategorySelected(cat.id)}
              >
                {cat.label}
              </li>
            ))}
          </ul>
        </div>

        <div className="flex m-7 flex-row">
          {/* Grade de Produtos */}
          <div className=" flex max-w-[80%] flex-wrap gap-6 justify-start">
            {loading ? (
              <p className="font-['coolvetica']">Carregando cardápio...</p>
            ) : filteredItems.length > 0 ? (
              filteredItems.map((item) => {
                const itemNoPedido = itensPedido[0].find(
                  (i) => i.id === item.id,
                );

                const qtdAtual = itemNoPedido ? itemNoPedido.qtd : 0;

                return (
                  <ProductBox
                    qtdAtual={qtdAtual}
                    key={item.id}
                    id={item.id}
                    nome={item.title}
                    descricao={item.description}
                    preco={item.price}
                    imagemUrl={item.imageUrl}
                    enviarPedido={receberPedido}
                  />
                );
              })
            ) : (
              <p className="font-['coolvetica'] text-gray-500">
                Nenhum item nesta categoria.
              </p>
            )}
          </div>
          {loading ? null : (
            <div>
              <CarrinhoModal
                qtd={itensPedido[0].length}
                itens={itensPedido[0]}
                valorTotal={itensPedido[1]}
                atualizarPedido={alterarQtdItemPedido}
                confirmarPedido={confirmarPedido}
              ></CarrinhoModal>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
