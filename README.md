# Agenda · Studio Iara Barreto

Um sistema web/aplicativo (PWA) minimalista e direto ao ponto para agendamento de clientes em salão de beleza, focado em **agilidade máxima** no dia a dia.

## Sobre o projeto

Este projeto foi desenvolvido no **Antigravity** com o intuito de **estudo** e também para **ajudar uma amiga que trabalha como colaboradora em um salão de beleza**. Ela precisava de uma ferramenta bem simples, leve e rápida para organizar e agendar suas clientes pelo celular — sem telas confusas, cadastros longos ou recursos desnecessários.

## Principais funcionalidades

- **Agenda em 3 visualizações:** **Dia** (com horários livres clicáveis para encaixes rápidos), **Semanal** (lista agrupada por dia no celular e grade horária no computador) e **Mensal** (calendário completo com resumo dos atendimentos).
- **Agendamento ultra-rápido:** Escolha data/horário, digite ou selecione a cliente (com cadastro automático na hora) e toque no procedimento — o horário de término é calculado automaticamente.
- **Ações em um toque:** Ao tocar em qualquer agendamento, é possível marcar como concluído, reagendar, editar, cancelar ou enviar lembrete pelo WhatsApp.
- **Cadastro enxuto de Procedimentos e Clientes:** Apenas o essencial (nome, duração padrão e cor do card; nome, WhatsApp opcional e histórico de visitas).
- **Aplicativo Android 100% Offline (PWA):** Funciona sem internet após instalado na tela inicial do celular, usando banco de dados local (`IndexedDB`).
- **Backup mensal no celular:** Lembrete automático a cada 30 dias para baixar uma cópia de segurança (`.json`) no aparelho e restaurar quando precisar.

## Tecnologias utilizadas

- HTML5, CSS3 e JavaScript puro (sem dependências ou etapa de build)
- Progressive Web App (`manifest.json` + Service Worker offline)
- Armazenamento local com `IndexedDB`

## Como usar localmente

Basta abrir o arquivo `index.html` no navegador ou publicar os arquivos diretamente em um serviço estático como **GitHub Pages**, **Netlify** ou **Vercel**.

---

*Projeto criado para fins de estudo e uso prático no dia a dia.*
