# PlayGrid - Virtual Tabletop (VTT)

O **PlayGrid** é uma plataforma de Virtual Tabletop (VTT) desenvolvida para rodar direto no navegador. O objetivo do projeto é permitir que mestres e jogadores de RPG de mesa compartilhem um mapa interativo em tempo real, facilitando a movimentação de tokens, combate e a imersão nas sessões.

## 🚀 Tecnologias Utilizadas

O projeto foi dividido em uma arquitetura moderna separando o ecossistema visual do servidor:

*   **Frontend:**
    *   **React:** Para a estrutura da interface e gerenciamento de estado.
    *   **Pixi.js:** Renderização de alta performance via WebGL para o grid e movimentação fluida dos tokens.
    *   **Socket.io-Client:** Comunicação em tempo real com o servidor.
    *   **React Router Dom:** Gerenciamento das rotas e navegação do app.

*   **Backend & Banco de Dados:**
    *   **Node.js & Express:** API ágil para gerenciamento de salas, usuários e persistência.
    *   **PostgreSQL (pg):** Banco de dados relacional para salvar fichas, mapas e campanhas.
    *   **Socket.io:** Sincronização instantânea das ações entre todos os jogadores conectados.
    *   **Dotenv & Cors:** Segurança, configuração de ambiente e controle de acessos.

