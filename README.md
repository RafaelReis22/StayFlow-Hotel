# 🌊 StayFlow Hotel System (Especialista)

![Versão](https://img.shields.io/badge/Versão-2.0-blueviolet)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.3-brightgreen)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-RLS%20Enforced-blue)

Este projeto é uma transformação **Especialista** do sistema legado "Sistema Hotel". Evoluímos uma aplicação Desktop Swing para uma infraestrutura moderna de **Gerenciamento Hoteleiro**, baseada na arquitetura **StayFlow**.

---

## 🏗️ Arquitetura do Sistema (StayFlow Specialist)

Conforme solicitado, o sistema implementa uma arquitetura robusta e escalável:

```mermaid
graph TD
    User((Usuário)) -->|Interação| Frontend[Frontend Web - React/Vite]
    Frontend -->|API Request| Backend[StayFlow Backend - Spring Boot]
    Backend -->|Data Access| Postgres[PostgreSQL Database]
```

### Principais Diferenciais Técnicos

1. **Painel de operação da recepção**: chegadas, hospedados e saídas do dia, progresso de check-in/check-out, hóspedes na casa e agenda da semana, tudo calculado a partir das reservas reais (React, Vite e Lucide-Icons).
2. **Check-in e check-out**: cada reserva segue o ciclo `CONFIRMADA → HOSPEDADA → FINALIZADA` (ou `CANCELADA` antes do check-in), com regras validadas no backend.
3. **Database Especialista**: Migrado para PostgreSQL com tipos de alta precisão (`NUMERIC` para valores financeiros e `DATE` para registros temporais).
4. **Segurança Simplificada**: Configuração pronta para expansão, focada em performance e facilidade de manutenção.

---

## 🗄️ Modelo de Dados (Especialista)

Refatoramos o modelo para garantir integridade e performance:

| Tabela | Coluna | Tipo | Descrição |
| :--- | :--- | :--- | :--- |
| `reservas` | `id` | SERIAL | Chave Primária |
| `reservas` | `valor` | NUMERIC(12,2) | Precisão financeira absoluta |
| `reservas` | `data_entrada` | DATE | Formato otimizado |
| `reservas` | `status` | VARCHAR(20) | `CONFIRMADA`, `HOSPEDADA`, `FINALIZADA` ou `CANCELADA` |
| `hospedes` | `id` | SERIAL | Chave Primária |
| `hospedes` | `nome` | VARCHAR(25) | Nome do hóspede |
| `hospedes` | `id_reserva` | BIGINT | Reserva do hóspede (exposta na API como `reservationId`) |

### Endpoints

| Método | Caminho | Descrição |
| :--- | :--- | :--- |
| `GET` / `POST` | `/api/reservations` | Lista e cria reservas (a data de saída precisa ser depois da entrada) |
| `POST` | `/api/reservations/{id}/check-in` | Reserva confirmada passa a hospedada |
| `POST` | `/api/reservations/{id}/check-out` | Reserva hospedada passa a finalizada |
| `POST` | `/api/reservations/{id}/cancel` | Cancela uma reserva que ainda não teve check-in |
| `DELETE` | `/api/reservations/{id}` | Exclui a reserva e desvincula os hóspedes |
| `GET` / `POST` / `DELETE` | `/api/guests` | Hóspedes; o `POST` aceita `reservationId` para vincular a uma reserva |

Erros de regra de negócio voltam com `{ "message": "..." }` (400, 404 ou 409).

---

## 🚀 Como Executar o Stack StayFlow

### Pré-requisitos
*   Java 21
*   Docker & Docker Compose
*   Node.js (v18+)

### 1. Subir a Infraestrutura
Use o `docker-compose.yml` para subir o banco de dados:
```bash
docker-compose up -d
```

### 2. Executar o Backend

```bash
mvn spring-boot:run
```

### 3. Executar o Frontend

```bash
cd frontend
npm install
npm run dev
npm test   # testes da lógica do painel (Vitest)
```

Acesse em: `http://localhost:3000`

---

## 📜 Licença
Este projeto foi transformado e é agora mantido por **Rafael (Especialista)**. Sob o selo StayFlow Hotel.
