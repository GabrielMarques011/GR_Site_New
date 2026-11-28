# Roadmap

## Concluído nesta etapa

- Loja pública completa (início, catálogo com busca/filtro/ordenação,
  produto, categorias, sobre, contato, carrinho com checkout via WhatsApp).
- Painel administrativo completo (login, dashboard, produtos, categorias,
  imagens, promoções, configurações, auditoria).
- Identidade visual própria (lilás) e design system documentado.
- Camada de dados Supabase (tipos, clientes, serviços) e proposta de
  auditoria de segurança (migration não aplicada).
- Testes unitários cobrindo as regras de negócio mais sensíveis (preço,
  promoção, validação, mensagem de WhatsApp).
- Documentação completa do projeto.
- Temas sazonais (campanhas) com seção em destaque na home e painel de
  ativação com prazo de validade.
- Cadastro e reconhecimento de clientes: cadastro simples sem login,
  sessão persistente por dispositivo, desconto de 5% na primeira compra
  com reserva transacional, preenchimento automático no checkout, e painel
  completo de gestão de clientes (indicadores, filtros, detalhes,
  benefício, mensagens de WhatsApp preparadas/confirmadas manualmente).
- Correção do registro de pedidos no histórico (o INSERT direto estava
  bloqueado por RLS sem causa identificada — ver SECURITY.md), confirmado
  com um pedido real salvo com o desconto de primeira compra aplicado.
- Admins podem cadastrar clientes diretamente pelo painel
  (`/administracao/clientes/novo`), para clientes que não têm/não querem
  fazer o próprio cadastro.
- Login em outro aparelho simplificado para apenas o WhatsApp cadastrado,
  sem código de recuperação — troca deliberada de segurança por
  simplicidade, pedida explicitamente pelo dono do negócio (ver
  SECURITY.md).
- Checkout dispensa nome e WhatsApp para cliente reconhecido (cadastro ou
  login) — só confirma os dados já identificados.
- Controle de pagamento por pedido: tela `/administracao/pagamentos`
  (pago/não pago, trocar status, botão de cobrança pelo WhatsApp com
  confirmação manual) e `/administracao/historico` virou um dashboard de
  vendas (indicadores, vendas concluídas por mês, proporção de pagamentos).
- Compra de Materiais (`/administracao/compras`): registrar compra com
  vários itens, fornecedor com busca/criação automática, comprovante
  (PDF/imagem, bucket privado), histórico com busca/filtros e indicadores.
- Subprodutos/kits: opções de compra dentro de um mesmo produto (ex:
  "Kit 20 lacinhos"), com quantidade fixa e preço próprio definido
  manualmente — nunca calculado a partir do preço unitário. Cadastro no
  painel (seção colapsável no formulário de produto), seletor de opção na
  página do produto, carrinho/checkout/WhatsApp tratando cada opção como
  sua própria linha, com revalidação de preço no servidor antes de fechar
  o pedido.
- Módulo Loja: segunda modalidade comercial (produtos de pronta entrega —
  acessórios, papelaria etc.), separada dos personalizados em toda tela e
  cálculo (`products`/`categories` ganham a coluna `kind`, em vez de
  tabelas duplicadas). Página própria (`/loja`), link na navegação, CRUD
  administrativo separado ("Produtos Loja", com busca/filtro por categoria
  e disponibilidade) e categorias próprias — reaproveitando 100% do
  formulário de produto, imagens, subprodutos/kits, promoções, carrinho e
  checkout já existentes. Estoque passa a ter validação e baixa de verdade:
  ao a administradora marcar um pedido como "Concluído", o estoque dos
  itens da Loja é debitado (bloqueando se insuficiente) e estornado
  automaticamente se o status voltar atrás — tudo na mesma transação
  (`set_order_status()`). Pedidos 100% personalizados continuam sem
  nenhuma mudança de comportamento.
- Insumos: a Compra de Materiais deixa de referenciar produtos e passa a
  usar um cadastro próprio e reutilizável de insumos (matéria-prima/
  material usado na fabricação dos personalizados — nome, categoria,
  unidade de medida, pacote padrão). Cada compra calcula automaticamente o
  custo unitário a partir do valor total pago e da quantidade adquirida
  (pacote ou avulso), sem arredondar o valor internamente, e mantém um
  histórico por insumo com a variação percentual de preço entre compras.
  Comprar um insumo não altera mais o estoque de nenhum produto — por
  pedido explícito, essa automação foi removida; repor o estoque de um
  produto da Loja agora é uma edição manual na tela do produto. Compras
  antigas (ligadas a produto) continuam no histórico exatamente como
  estavam, só leitura.

## Pendente — depende de ação da proprietária/configuração externa

- [ ] Fornecer a chave anon/publicável real do Supabase e validar a
      conexão de ponta a ponta.
- [ ] Revisar e aplicar `supabase/migrations/0001_security_hardening.sql`.
- [ ] Criar repositório no GitHub e enviar o código (ver DEPLOYMENT.md).
- [ ] Deploy na Vercel + configuração de domínio `designersgr.com.br`.
- [ ] Confirmar o plano da Vercel adequado para uso comercial.
- [ ] Fornecer a logo oficial (ou aprovar o placeholder "GR").
- [ ] Cadastrar o catálogo real de produtos e categorias pelo painel.
- [ ] Preencher Configurações (texto institucional, WhatsApp, Instagram,
      endereço, link do mapa) com os dados definitivos.

## Ideias para versões futuras (não implementadas — fora do escopo pedido)

- Pagamento online (explicitamente fora do escopo desta versão).
- Múltiplas variações de produto (cor/tamanho) como entidades próprias,
  caso o catálogo cresça nessa direção.
- Função/view no Postgres para ordenar por preço efetivo diretamente no
  banco, se o catálogo crescer a ponto de a ordenação em memória (ver
  ARCHITECTURE.md) deixar de ser eficiente.
- Página de confirmação de pedido com número de protocolo (hoje o pedido é
  só a mensagem de WhatsApp).
- Internacionalização (hoje o site é 100% em português, para o público da
  GR Design).
- Notificações por e-mail para a proprietária a cada novo pedido via
  WhatsApp (hoje o WhatsApp já cumpre esse papel).
- Envio automático de mensagens (aniversário, boas-vindas) via WhatsApp
  Cloud API da Meta — decisão explícita de não usar nesta versão (custo e
  complexidade de credenciais/templates aprovados); hoje o painel só
  identifica e prepara a mensagem, o envio é manual.
