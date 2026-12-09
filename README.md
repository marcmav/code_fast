# Plan Advisor — Frontend Web Desktop (com Popup de Adesão Simulada)

Aplicação web desktop interativa fiel ao protótipo do Figma, incluindo o modal/popup de confirmação simulada ao clicar em **Aderir** na Etapa 04 / 04.

## Estrutura de Ficheiros
- `index.html` — Layout desktop (barra lateral + área de trabalho) e estrutura do popup modal.
- `css/styles.css` — Estilos locais autónomos, paleta creme/ameixa/verde-lima, tabela comparativa e estilização do popup.
- `js/data.js` — Catálogo de tarifários (`Flex 20`, `Flex 25`, `Flex 18`), regras de excedentes e formatação em Kwanzas (`Kz`).
- `js/app.js` — Lógica das 5 etapas, cálculo dinâmico de excedentes e abertura/fecho do popup de adesão simulada.

## Como executar no VS Code
1. Extraia o ficheiro `.zip` e abra a pasta `plan-advisor-desktop` no **VS Code**.
2. Clique com o botão direito em `index.html` e selecione **Open with Live Server**.


how to run:

export DASHSCOPE_API_KEY="sk-your-real-key"
uvicorn app.main:app --reload
