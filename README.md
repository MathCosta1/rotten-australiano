# Rotten Australiano

Calculadora de notas de filmes em português. Dê uma nota inteira de 0 a 10 para roteiro, direção, atuação, fotografia, trilha sonora e impacto geral. A nota média é a média aritmética dos critérios preenchidos, com uma casa decimal.

## Executar localmente

Instale as dependências, faça o build e inicie o servidor:

```sh
npm ci
npm run build
python3 -m http.server 3000 --directory dist
```

## Netlify

Importe este repositório no Netlify. O arquivo `netlify.toml` configura o comando de build e publica os arquivos estáticos em `dist`.

## Notas por filme

A aba **Notas por filme** é pública. Para publicar, entre com uma conta e preencha o título, o nome de exibição e pelo menos uma nota. A mesma conta pode atualizar sua avaliação ao publicar novamente para o mesmo título. Avaliações antigas continuam disponíveis no navegador onde foram salvas e podem ser publicadas manualmente.

O site usa o Supabase Auth por e-mail e a tabela `public.rotten_australiano_ratings`. A migração está em `supabase/migrations`. A configuração do navegador contém apenas a URL e a chave publicável. Para direcionar a confirmação de novos cadastros ao site, adicione a URL do Rotten Australiano à lista de URLs de redirecionamento do Auth no Supabase.
