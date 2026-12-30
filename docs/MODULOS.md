# Arquitetura modular do Núcleo

O catálogo tem onze entradas. As cinco implementações existentes permanecem básicas e funcionais. Esta etapa não acrescenta funcionalidades de negócio.

| Módulo | Chave persistida | Disponibilidade |
| --- | --- | --- |
| Pacientes | patients | Indisponível |
| Profissionais | professionals | Indisponível |
| Serviços | services | Indisponível |
| Agenda | agenda | Disponível, agenda básica |
| Financeiro | finance | Disponível, lançamentos básicos |
| Pilates | pilates | Indisponível |
| Prontuários | records | Indisponível |
| Relatórios | reports | Disponível, indicadores básicos |
| Clientes | clients | Disponível, clientes do estabelecimento |
| Usuários | users | Disponível, vínculos e permissões |
| Estoque | inventory | Indisponível |

## Organização

- modules/core/types.ts define contratos de catálogo e contexto.
- modules/core/catalog.ts centraliza identificação, rota, ícone, categoria, disponibilidade, ordem, dependências e permissões.
- modules/core/context.ts consulta identidade, cliente, sistema, vínculo, flags e permissões no servidor.
- modules/core/policy.ts concentra decisões compartilhadas de acesso, navegação e dependências.
- modules/core/schema.ts valida seleções administrativas com Zod.
- modules/clients, agenda e finance contêm as validações das implementações existentes.
- modules/shared/workspace.tsx mantém os componentes compartilhados dessas implementações.
- modules/shared/registry.ts lista os adaptadores de persistência realmente implementados.
- modules/reports/service.ts consulta indicadores somente de fontes habilitadas e autorizadas, usando o cliente de sessão e RLS.
- A API de usuários mantém seu contrato e reutiliza o contexto modular.
- lib/tenant-modules.ts e components/tenant/module-workspace.tsx preservam os imports existentes.
- tests/modules contém testes de regras e integração das rotas com transporte simulado.

Cada módulo novo deve acrescentar componentes, schema, tipos de domínio e serviços na própria pasta à medida que forem implementados. Não foram criadas pastas vazias ou páginas simuladas.

## Ativação e dependências

system_modules continua sendo a fonte PostgreSQL das flags por system_id. O Sistema Pai exige systems.update. Salvar grava somente as flags dos módulos disponíveis daquele sistema, registra auditoria e invalida o layout. Desabilitar não exclui dados.

Dependências são obrigatórias e transitivas. Seleções inconsistentes são rejeitadas. Ciclos falham de forma fechada. Pilates prevê Pacientes, Profissionais, Serviços e Agenda. Prontuários prevê Pacientes e Profissionais. Essas são definições iniciais para implementação futura.

Relatórios não exige todos os módulos como dependência. Cada indicador verifica separadamente o módulo de origem e sua permissão de consulta. Um indicador não autorizado é omitido.

Ativar um módulo já publicado não exige deploy. Publicar uma nova implementação exige código, testes e, quando necessário, migration. A navegação é atualizada no próximo carregamento ou atualização da página. Não há assinatura Realtime nesta etapa.

## Acesso

A identidade vem de Supabase Auth. O contexto exige perfil, cliente, sistema e vínculo ativos. Um administrador de Sistema Filho não recebe permissão do Sistema Pai. Falhas de consulta bloqueiam o acesso.

Cada operação reconsulta o contexto. O contexto não deve ser aceito do navegador nem colocado em cache global. Consultas filtram system_id. As políticas existentes de tenant_customers, tenant_appointments e tenant_finance_entries exigem módulo e permissão em operações de dados.

A migration 20261230165510_modular_access_context.sql reforça o helper privado usado pelas políticas existentes, incluindo cliente ativo, vínculo ativo e módulos implementados. Ela não foi aplicada em produção. Aplicar somente após aprovação e teste em banco de homologação. Não altera tabelas nem elimina dados. Permissões futuras e suas RLS deverão ser adicionadas junto às respectivas implementações.

## Validação e limites

Executar npm test, npx tsc --noEmit --incremental false, npm run lint e npm run build.

Os testes usam o cliente Supabase real com transporte simulado para conferir as rotas, payloads, filtros, auditoria, ativação e bloqueios. Isso não equivale a executar RLS no PostgreSQL real. A migration requer validação em homologação antes da aprovação de produção.

As correções locais da etapa anterior de permissões e formulários de autenticação permanecem no diretório de trabalho. Esta etapa não publica deployment nem aplica migration.

## Arquivos integrados nesta etapa

- app/api/admin/systems/[id]/modules/route.ts usa a seleção validada e impede ativação de módulos indisponíveis.
- app/api/app/[slug]/route.ts usa os schemas de domínio, o registro de adaptadores e o serviço de relatórios.
- app/api/app/[slug]/users/route.ts usa a autorização modular compartilhada.
- app/app/[slug]/layout.tsx gera a navegação a partir do contexto comum.
- components/admin/system-modules-manager.tsx mostra disponibilidade e dependências.
- components/tenant/module-workspace.tsx reexporta a implementação compartilhada movida para modules.
- lib/auth/tenant-module-access.ts mantém a interface de autorização usada pelas páginas existentes.
- lib/tenant-modules.ts preserva os imports do catálogo anterior.
- tests/modules/policy.test.ts valida catálogo, dependências e permissões.
- tests/modules/activation.test.ts exercita ativação, desativação, auditoria e isolamento através da API.
- tests/security/tenant-users.test.ts verifica bloqueios de escrita por contexto e vínculo.
- tests/security/migration.test.ts foi ajustado ao catálogo expandido.
- vitest.config.mts configura a resolução dos imports do projeto nos testes.

As definições de Pacientes e Clientes são independentes. Nenhum dado clínico ou regra de negócio desses módulos futuros foi criado.
