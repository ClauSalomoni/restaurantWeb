# Documentação de Endpoints da API

* **Base URL:** `http://localhost:3000`
* **Autenticação:** Rotas protegidas exigem o header `Authorization: Bearer <token>`.

---

## 1. Autenticação

| Método | Endpoint | Acesso | Body (JSON) | Respostas |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/auth/register` | Público | `{ "name": "string", "email": "string", "password": "string" }` | `201` Usuário criado (`CLIENT`)<br>`400` E-mail já cadastrado |
| `POST` | `/auth/login` | Público | `{ "email": "string", "password": "string" }` | `200` `{ token, user: { id, name, email, role, isActive } }`<br>`401` Credenciais inválidas |

---

## 2. Cardápio

| Método | Endpoint | Acesso | Body (JSON) | Respostas |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/cardapio` | Público | — | `200` Array de `MenuItem` |
| `GET` | `/cardapio/admin` | `ADMIN` ou `EMPLOYEE` ativo | — | `200` Array de `MenuItem` **incluindo os pausados** (`available: false`) |
| `POST` | `/cardapio/admin` | `ADMIN` ou `EMPLOYEE` ativo | `{ "title": "string", "description": "string", "price": 49.90, "category": "ENTRADA \| PRATO_PRINCIPAL \| SOBREMESA", "available": true }` | `201` Prato criado<br>`400` Campos obrigatórios ausentes<br>`401` / `403` Não autorizado |
| `PUT` | `/cardapio/admin/:id` | `ADMIN` ou `EMPLOYEE` ativo | `{ "title"?: "string", "description"?: "string", "price"?: 55.00, "category"?: "string", "available"?: false }` | `200` Prato atualizado<br>`404` Prato não encontrado |

---

## 3. Reservas

> Reservas apenas sexta (19h00), sábado (19h00) e domingo (12h30). O cliente escolhe só o dia; o backend escolhe a primeira mesa livre.

| Método | Endpoint | Acesso | Body (JSON) | Respostas |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/reservas/disponibilidade/:data` | Público | — (data no formato `AAAA-MM-DD`) | `200` `{ data, mesasDisponiveis }`<br>`400` Data inválida |
| `POST` | `/reservas` | Usuário logado | `{ "data": "2024-10-18" }` | `201` `{ message, reserva: { id, data, mesa, status } }`<br>`400` Dia fechado, data passada, já reservou nesse dia ou sem mesas livres<br>`401` Não logado |
| `GET` | `/reservas/minhas` | Usuário logado | — | `200` Array de `{ id, data, status, mesa }` (mais recentes primeiro) |
| `PATCH` | `/reservas/:id/cancelar` | Dono da reserva | — | `200` Reserva cancelada<br>`400` Não está confirmada ou já passou<br>`404` Reserva não encontrada (ou é de outro usuário) |

---

## 4. Pedidos

> Pedido antecipado: sempre ligado a uma reserva confirmada e futura do próprio usuário. O preço de cada item vem do banco (o front-end só manda o id e a quantidade).

| Método | Endpoint | Acesso | Body (JSON) | Respostas |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/pedidos` | Usuário logado | `{ "reservationId": 2, "itens": [{ "menuItemId": 1, "quantidade": 2 }], "observacoes"?: "string" }` | `201` `{ message, pedido: { id, total, status } }`<br>`400` Dados inválidos, reserva já passou ou prato indisponível<br>`404` Reserva não encontrada (ou é de outro usuário) |

---

## 5. Atendimento Presencial (app dos funcionários `smart-printer-sa`)

> Todas as rotas abaixo exigem `ADMIN` ou `EMPLOYEE` ativo. Uma mesa com reserva confirmada para hoje não pode ser aberta. Se a impressora falhar, o pedido/fechamento é salvo mesmo assim e a resposta traz um `aviso`.

| Método | Endpoint | Acesso | Body (JSON) | Respostas |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/atendimento/mesas` | Equipe | — | `200` Array de `{ numero, situacao: "LIVRE \| OCUPADA \| RESERVADA", sessaoId }` |
| `POST` | `/atendimento/mesas/:numero/abrir` | Equipe | — | `201` Mesa aberta (cria `TableSession`)<br>`400` Mesa ocupada ou reservada hoje<br>`404` Mesa não encontrada |
| `GET` | `/atendimento/sessoes` | Equipe | — | `200` Mesas abertas: `{ id, mesa, abertaEm, total, pedidos: [{ id, horario, observacoes, impresso, total, itens: [{ nome, quantidade, subtotal }] }] }` |
| `POST` | `/atendimento/sessoes/:id/pedidos` | Equipe | `{ "itens": [{ "menuItemId": 1, "quantidade": 2 }], "observacoes"?: "string" }` | `201` Pedido salvo e impresso na cozinha (`printStatus` PRINTED/FAILED)<br>`404` Mesa não está aberta |
| `POST` | `/atendimento/sessoes/:id/fechar` | Equipe | — | `200` Conta impressa e mesa fechada `{ message, total, aviso }`<br>`404` Mesa não está aberta |

---

## 6. Usuários e Equipe

> Todas as rotas abaixo exigem `ADMIN`.

| Método | Endpoint | Acesso | Body (JSON) | Respostas |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/users/employees` | `ADMIN` | — | `200` Lista de usuários com `role: EMPLOYEE` |
| `PATCH` | `/users/employees/promote` | `ADMIN` | `{ "email": "funcionario@email.com" }` | `200` Promove `CLIENT` para `EMPLOYEE` ativo<br>`404` E-mail não encontrado |
| `PUT` | `/users/employees/:id/activate` | `ADMIN` | `{ "isActive": true }` | `200` Ativa ou desativa o funcionário<br>`404` Funcionário não encontrado |
| `PATCH` | `/users/employees/:id/role` | `ADMIN` | `{ "role": "EMPLOYEE \| CLIENT \| ADMIN" }` | `200` Perfil atualizado<br>`400` Role inválido |

---

## 7. Telas do Front-end (React Router)

| Rota | Tela | Acesso | Endpoints utilizados |
| :--- | :--- | :--- | :--- |
| `/` | `Reservas` | Público (confirmar exige login) | `GET /reservas/disponibilidade/:data`, `POST /reservas` |
| `/cardapio` | `Cardapio` | Público (pedir exige login e reserva) | `GET /cardapio`, `GET /reservas/minhas`, `POST /pedidos` |
| `/cardapio/admin` | `AdminCardapio` | `ADMIN` ou `EMPLOYEE` ativo | `GET /cardapio/admin`, `POST /cardapio/admin`, `PUT /cardapio/admin/:id` |
| `/employees` | `AdminUsers` | `ADMIN` | `GET /users/employees`, `PATCH /users/employees/promote`, `PUT /users/employees/:id/activate` |
