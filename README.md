# code-by-erick

Portfólio de Erick Palheta, analista de TI. Site estático, sem etapa de build: abra o `index.html` ou sirva a pasta.

- `index.html`, `blog.html`: páginas
- `style.css`: cores e tamanhos principais em `:root`
- `index.js`: partículas do topo, mapa da stack, terminal e rolagem
- `shapes.js`: contornos usados pelas partículas
- `assets/`: logos, fontes e GSAP, tudo local

Para incluir uma tecnologia no mapa, copie um `<li>` da seção `#stack`. `data-to` indica o grupo; `data-d` e `data-m` são a posição (x,y em %) no computador e no celular.

Para incluir um comando no terminal, adicione uma função em `commands` no `index.js` e, se quiser um atalho, um `<button data-cmd>` no `index.html`.

Animação com [GSAP](https://gsap.com/standard-license). Fontes Familjen Grotesk e JetBrains Mono (OFL). Logos pertencem às respectivas marcas.
