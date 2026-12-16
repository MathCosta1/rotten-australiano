# Rotten Australiano

Calculadora de notas de filmes em português. Dê uma nota inteira de 0 a 10 para roteiro, direção, atuação, fotografia, trilha sonora e impacto geral. A nota média é a média aritmética dos critérios preenchidos, com uma casa decimal.

## Executar localmente

Abra `public/index.html` no navegador ou execute:

```sh
python3 -m http.server 3000 --directory public
```

## Netlify

Importe este repositório no Netlify. O arquivo `netlify.toml` configura a pasta `public` como diretório de publicação. O site é estático e dispensa comando de build.

## Notas por filme

Na calculadora, preencha o título do filme, o nome da pessoa e pelo menos uma nota, depois clique em **Salvar avaliação**. A aba **Notas por filme** mostra a média de cada pessoa. Salvar novamente com o mesmo título e nome atualiza aquela avaliação. O histórico é mantido no navegador em que foi registrado.
