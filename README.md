# NILE Shop — Ateliê Geek & Artesanal

Primeira versão organizada do protótipo da loja NILE. O visual original foi preservado e o código foi separado para facilitar a manutenção.

## Estrutura

- `index.html` — estrutura e conteúdo da página
- `css/style.css` — estilos personalizados
- `js/script.js` — interações da página
- `assets/images/` — fotos de produtos, banners e imagens

## Como visualizar

Abra `index.html` no navegador. A página utiliza Tailwind CSS via CDN e Google Fonts, então precisa de conexão com a internet para carregar esses recursos.

## Estado atual

Esta é uma **prévia visual**. Catálogo, carrinho, cadastro de produtos, pedidos e pagamentos ainda não estão conectados a banco de dados ou serviços de pagamento.

## Próximas fases

1. Refinar identidade visual e responsividade
2. Criar catálogo real com produtos e categorias
3. Implementar carrinho funcional
4. Conectar Supabase para produtos, estoque e pedidos
5. Criar painel administrativo seguro
6. Integrar checkout e Mercado Pago
7. Testar e publicar

## Publicação pela Vercel

Envie os arquivos e pastas deste projeto para o repositório GitHub conectado à Vercel. Como o site é estático nesta etapa, não precisa configurar comando de build.

## Catálogo e carrinho (fase demonstrativa)
- Catálogo JavaScript com produtos de exemplo.
- Filtro por categoria e busca.
- Carrinho com quantidade, remoção e total calculado.
- Produtos/preços temporários no `js/script.js`; ainda sem banco, estoque real, checkout ou pagamento.


## Conectar catálogo ao Supabase
1. No Supabase, copie a Project URL e a Publishable key (chave pública `sb_publishable_`).
2. Abra `js/supabase-config.js` e substitua `COLE_AQUI_A_PROJECT_URL` e `COLE_AQUI_A_PUBLISHABLE_KEY`.
3. Envie o arquivo atualizado ao GitHub; o Vercel fará novo deploy.
4. A página tenta buscar produtos ativos na tabela `products`; se não conseguir ou a tabela estiver vazia, mantém os seis produtos demonstrativos.
5. Para exibir fotos, use URL pública de imagem no campo `image_url`.

A chave Publishable é apropriada para uso no navegador, mas a segurança depende das políticas RLS. Nunca use `service_role`/secret key no front-end. Esta etapa só lê produtos; cadastro administrativo, pedidos e pagamento ainda não estão implementados.
