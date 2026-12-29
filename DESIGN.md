# NÚCLEO

Use a marca de components/brand e a fonte Inter local. O símbolo compacto é o mesmo SVG do favicon. Preserve a proporção e mantenha espaço livre de um quarto da altura da marca.

## Novas telas

Use Workspace de components/layout/topbar nas áreas privadas. Os layouts de admin e app/[slug] já o incluem. Registre as páginas em navigation e preserve a autorização do servidor. A busca do cabeçalho cobre os destinos de navegação. O indicador de rede representa o navegador.

Use os tokens do app/globals.css, escala de 4 px, cartões com raio de 16 px e controles de 12 px. Prefira text-foreground, text-muted, bg-surface, bg-brand, bg-brand-soft e text-teal. Reserve o índigo para ações e a lavanda para seleção. Não comunique estado só por cor.

Use Surface, Button, Input e StatusBadge de components/ui/primitives. Use useTable para paginar dados carregados, com busca local desativada quando houver busca no servidor. Ações irreversíveis precisam de confirmação em dialog. Use labels visíveis, foco por teclado, mensagens com role e botões desabilitados enquanto a operação está em curso.

## Clientes

O layout de cada ambiente lê a identidade do sistema autorizado. Aplique as variáveis apenas no contêiner .tenant. Logos devem vir de uma URL HTTPS confiável em logo_url. Cores claras recebem ajuste de contraste.

## Verificação

Execute npm test, npm run lint e npm run build. Com a aplicação em localhost na porta 3100 e Chromium do Playwright instalado, execute node tests/visual.mjs. Verifique também navegação por teclado e telas autenticadas com contas de teste autorizadas antes de liberar alterações de acesso.
