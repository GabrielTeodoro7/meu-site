# Universo GT

[Site no ar](https://gabrielteodoro7.github.io/meu-site/) · [Modo Pro](https://gabrielteodoro7.github.io/meu-site/pro.html) · [GT Studio (página pública)](https://gabrielteodoro7.github.io/meu-site/admin.html)

- **TH (Gabriel Teodoro)** é o creator do Universo GT. A entrada principal reúne: transmissões, melhores momentos, fé, lifestyle, resenha e GT Arcade. A entrada vai direto ao quarto do TH; a rolagem conduz as cenas, e o botão no topo para ou liga a animação. Preferências, favoritos e recordes ficam no navegador. Se ele não permitir gravar os favoritos, a lista funciona só naquela aba e o site avisa.
- **J.A.R.V.I.S.** funciona por texto e ajuda a encontrar seções, conteúdos e os quatro projetos do Modo Pro, incluindo DEU BICHO! Em navegadores compatíveis, **Opções de voz** permite ouvir respostas com uma voz local em português do Brasil e, se houver reconhecimento local, ditar a pergunta. O microfone só é acionado ao clicar em **Ditar pergunta**; revise o texto antes de enviar. Não usa a voz do ChatGPT.
- **[Portfólio profissional](https://gabrielteodoro7.github.io/meu-site/pro.html)** abre diretamente no trabalho de Gabriel Teodoro. Inclui o [currículo em PDF](https://gabrielteodoro7.github.io/meu-site/assets/pro/Gabriel-Teodoro.pdf), [LinkedIn](https://www.linkedin.com/in/gabriel-teodoro-07718a37b), quatro demonstrações locais e um [contato para oportunidades](https://gabrielteodoro7.github.io/meu-site/pro.html#contato). Os dados públicos do GitHub são consultados ao entrar em Projetos ou chegar à lista pela rolagem.
- **GT Studio** permite preparar publicações, visualizar o texto e editar a configuração de canais e agenda, além de preparar entradas individuais para o catálogo de vídeos. Dados publicados estão em `posts/`, `posts.json` e `creator.json`.

## Portfólio de Gabriel Teodoro

O Modo Pro em `pro.html` tem uma única página rolável. O atalho `#projetos` abre a busca. Também é possível compartilhar um estudo específico com `#projeto-pedeon`, `#projeto-aprimore`, `#projeto-launchcontrol` ou `#projeto-deu-bicho`. O texto, o currículo, os créditos e os links dos projetos continuam disponíveis sem JavaScript. Os exemplos interativos funcionam no navegador, sem pedidos, tarefas ou orçamentos reais.

A rolagem conduz uma sequência só, nos dois sentidos:

1. **Abertura e Sobre mim:** um corredor escuro termina nas portas do logo GT, que abrem para um estúdio branco com o retrato original de Gabriel. Um boneco dele senta no nome, acena e leva ao contato.
2. **PedeON:** o pedido sai do celular, corre pelos fios de uma rua em 3D, chega à lanchonete e vai de carro até a casa de quem pediu.
3. **Aprimore 6.0:** a câmera entra pela janela e chega ao caderno. As chaves de acessibilidade mudam a cena inteira.
4. **LaunchControl:** a roda do carrinho sai e o freio se desmonta para explicar cada etapa do serviço.
5. **DEU BICHO!:** a arte do jogo se separa em planos e, no fim, aparece no monitor da mesa de Gabriel.
6. **Trajetória:** o carro sai de Cidade Ocidental antes do amanhecer. As placas da estrada mostram a formação e os quatro projetos.
7. **Contato:** o sol nasce, a tela clareia e o estúdio branco volta com o retrato.

O 3D é WebGL2 escrito à mão em `assets/filme/`, sem biblioteca, modelo ou vídeo externo:

| Arquivo | Papel |
| --- | --- |
| `direcao.js` | Liga a rolagem às cenas e escolhe o que desenhar |
| `placa.js` | Pede o WebGL e recusa desenho por software |
| `corredor.js` | Corredor, portas e estúdio branco do Modo Pro |
| `malha.js`, `glifos.js`, `carro.js` | Geometria, letras e carro montados na hora |
| `mundo.js`, `cidade.js`, `caderno.js` | Luz e materiais, a rua do PedeON e a mesa do Aprimore |
| `freio.js` | Roda e freio do LaunchControl |
| `capitulos.js` | Coreografia de PedeON, Aprimore e LaunchControl, pedida na primeira rolagem |
| `bicho.js` | Planos da arte do DEU BICHO! e o recuo até a mesa |
| `estrada.js` | Estrada da Trajetória, do escuro ao nascer do sol |
| `boneco.js` | Boneco da abertura, desenhado por código. Chega depois que o nome pousa |

As cenas se montam em fatias de poucos milissegundos (`respiro` em `direcao.js`), para a rolagem e os toques não esperarem.

O botão de pausa no topo desliga a animação. A página então conta a mesma história em fotos tiradas das próprias cenas (`assets/pro/fotos.js`, `fotos.css` e `fotos/`), sem baixar o código do filme, e mantém o capítulo em que a pessoa estava. O boneco vira a imagem `assets/serra/mini-gabriel.webp`. Quem usa o aparelho com movimento reduzido já entra nessa versão e pode ligar a animação pelo mesmo botão. A folha opcional de fotos carrega sem bloquear o currículo ou os controles, e é reutilizada ao alternar o modo; se falhar ou demorar mais de oito segundos, os capítulos continuam em HTML/CSS com as telas originais do PedeON. Sem WebGL ou com economia de dados, os capítulos aparecem em HTML e CSS. As telas de PedeON, Aprimore e LaunchControl são capturas reais dos projetos, com dados de exemplo. A arte do DEU BICHO! é conceitual e a página diz isso. A rua, as letras, o freio, a estrada e o boneco são ilustrações, não telas dos produtos nem fotos. A simulação de DEU BICHO! reproduz quatro configurações sem bots da [regra pública em C++](https://github.com/GabrielTeodoro7/Deu-Bicho/blob/5aab3783024180bf586eb81034143cadcf68676d/Source/DeuBicho/Private/HeistRules.cpp). A rolagem nativa funciona nos dois sentidos. O site respeita a preferência de movimento do dispositivo, a escolha no topo ou no rodapé e o modo de economia de dados sinalizado pelo navegador.

O currículo fica em `assets/pro/Gabriel-Teodoro.pdf`. Para atualizá-lo, edite `docs/pro-curriculo.html` e exporte uma página A4 com os fundos ativados, sem cabeçalhos ou rodapés do navegador. Confira o texto e os links antes da publicação. Os ícones das redes na abertura são do [Font Awesome Free](https://fontawesome.com) 7.3.1, com licença CC BY 4.0. A prévia para redes sociais é uma captura em 1200 × 630 do próprio portfólio.

## O quarto do TH

O Creator acontece inteiro dentro de uma miniatura do quarto de Gabriel, montada por código a partir do setup real. Na abertura, o boneco do modo Pro salta, acena e dança com o fone na mão. A rolagem aproxima a câmera, ele põe o fone e pula na cadeira para o "Ao vivo". Dali em diante muda de atividade a cada seção: live, vídeos, fé, academia, muay thai, games, futebol, resenha e fliperama. Sete objetos da abertura levam às seções. No tema claro, a lâmpada do quarto acende.

| Arquivo | Papel |
| --- | --- |
| `assets/serra/scene.js` | Chama o quarto quando a página termina de carregar. Com a animação parada, só no primeiro gesto |
| `assets/serra/palco.js`, `quarto.css` | Montam as seções, ligam a rolagem às paradas e trocam a cena pelas fotos |
| `assets/filme/quarto.js` | Câmeras, luzes e ações do boneco |
| `assets/filme/quarto-malha.js` | Peças do quarto |
| `assets/filme/quarto-luz.js`, `assets/serra/quarto-luz.webp` | Luz calculada antes e guardada ponto a ponto |
| `assets/serra/quarto/` | Fotos da cena para a versão parada. `oi.webp` e `oi-p.webp` abrem a página nas duas versões: a cena ao vivo começa no mesmo quadro |
| `tools/quarto/refaz.sh` | Recalcula a luz e as fotos depois de mudar uma peça, uma luz ou uma parada. Não vai para o site |

O botão do topo diz "Parar animação" ou "Ligar animação" em qualquer largura. É o mesmo do modo Pro, e a escolha vale nas duas páginas. Sem animação, sem placa de vídeo ou com economia de dados ligada no aparelho, as seções usam as fotos, cada uma pedida só quando chega perto.

## Canais oficiais do TH

[KICK: souoth](https://kick.com/souoth) · [YouTube: TH](https://www.youtube.com/@ugabrielteodoro) · [Instagram](https://www.instagram.com/ugabrielteodoro) · [TikTok](https://www.tiktok.com/@ugabrielteodoro)

Em [Ao vivo](https://gabrielteodoro7.github.io/meu-site/#aovivo), o player oficial da KICK carrega ao entrar na seção, sem reprodução automática. Se o navegador sinalizar economia de dados, o player espera pelo botão **Carregar player da KICK**. Se o módulo falhar, é possível tentar de novo sem recarregar a página. O link oficial continua disponível nos dois casos.

**O player não é um indicador de live.** A agenda mostra horários cadastrados, não um status online/offline. O [rascunho de integração com a API oficial](https://github.com/GabrielTeodoro7/meu-site/pull/243) ainda não está ativo: precisa de um servidor autorizado, credenciais fora do GitHub Pages e um teste com início e encerramento de live real. O catálogo mostra apenas vídeos cadastrados.

## Publicação e segurança

O GitHub Pages é estático. **O GT Studio publicado é um editor público, não um painel privado.** Ele gera prévias, rascunhos e arquivos de exportação, mas não recebe credenciais nem publica. Não use o editor público para rascunhos confidenciais. O backend Java em `backend/` não faz parte do deploy.

As páginas Creator e Pro limitam scripts, conexões e quadros incorporados por Content Security Policy (CSP). O Creator permite conexões do próprio site e apenas os players oficiais da KICK e do YouTube (domínio youtube-nocookie.com); o Pro permite também a API pública do GitHub e não incorpora quadros externos. Antes de ativar uma nova integração, revise os domínios necessários e teste a política. A CSP é uma proteção adicional, não substitui autenticação nem validação no servidor.

Publique pela sua sessão autenticada no GitHub, de preferência por uma branch e um pull request. A opção antiga de publicação direta continua disponível apenas na cópia de desenvolvimento local, fora do pacote do Pages. Nunca coloque tokens no código, no repositório ou em mensagens.

### Publicar sem colar um token no Studio

1. Para uma publicação nova, confira a prévia, clique em **Gerar arquivos para baixar** e use **Baixar Markdown** e **Baixar entrada JSON**. A opção **Como publicar pelo GitHub** retorna a estas instruções. O rascunho JSON é uma cópia para continuar editando; não faz parte do site.
2. Na sua sessão autenticada no GitHub, crie uma branch. Adicione o Markdown em `posts/` e insira o objeto JSON no array existente de `posts.json`, sem sobrescrever o índice inteiro. Para editar uma publicação existente, confira o arquivo e a entrada originais antes de alterar. Antes de enviar, rode `python3 .github/scripts/check_public_posts.py` para validar o índice.
3. Para mudar canais ou agenda, use **Baixar configuração JSON** e revise as diferenças com o `creator.json` atual antes de incluir a mudança no PR. Deixe campos sem confirmação vazios. Rode `python3 .github/scripts/check_public_creator.py` antes de abrir o PR: ele verifica os links das plataformas, datas com fuso e campos obrigatórios dos vídeos.
4. Para incluir um vídeo sem criar uma publicação de texto, abra **Catálogo de vídeos** no GT Studio, preencha os dados de um vídeo já publicado e use **Baixar entrada de vídeo**. Adicione apenas o objeto JSON à lista `videos` do `creator.json` atual, preservando canais, agenda e outros vídeos. A ferramenta verifica o formato e, se o catálogo estiver carregado, a duplicação do link ou ID do YouTube; revise a autoria, a disponibilidade e possíveis duplicatas com `posts.json` antes de publicar. Nenhum vídeo é enviado automaticamente.
5. Abra o pull request e confirme que **Responsive QA** passou. Depois de integrar na `main`, acompanhe **Deploy GitHub Pages** em [Actions](https://github.com/GabrielTeodoro7/meu-site/actions) e confira o resultado no site. Um PR aprovado ainda não é publicação.

Canais e agenda só aparecem como confirmados quando configurados. Sem integração oficial, o site não confirma se uma transmissão está no ar e não importa vídeos automaticamente. Quando há um clipe do YouTube no catálogo, o player carrega só depois de escolher assistir; o mesmo vídeo também pode ser aberto diretamente no YouTube.

## Desenvolvimento e verificação

```sh
python3 -m http.server 8080
```

Para rodar os testes no Chromium:

```sh
npm install --ignore-scripts --no-save --package-lock=false @playwright/test@1.56.1 axe-core@4.10.3
npx playwright install chromium
npx playwright test --config=playwright.config.cjs
```

Não inicie o servidor manualmente enquanto roda os testes: a configuração Playwright inicia seu próprio servidor na porta 8080. A hospedagem usa o workflow `pages.yml` para publicar apenas arquivos públicos da branch `main`, depois que os testes passarem. A mesma suíte roda em pull requests destinados à `main`.

A suíte Chromium inclui uma barreira automatizada de acessibilidade com axe-core,
nos três HTMLs públicos, em 390 e 1440 px, nos temas claro e escuro. Violações
detectadas fazem o teste falhar. Resultados inconclusivos (por exemplo, contraste
sobre gradientes ou fotografias) ficam anotados para revisão manual; a ausência
de violações automáticas não demonstra conformidade integral com WCAG.

A checagem WebKit roda em paralelo sobre o pacote público: links oficiais sem
JavaScript, navegação após girar a tela, recuperação do player, compartilhamento,
favoritos temporários e capa do Modo Pro. WebKit em CI não substitui testar o site
em aparelhos físicos. O [roteiro para Android e iPhone](https://github.com/GabrielTeodoro7/meu-site/issues/230) continua aberto; não registre contas, rostos ou voz ao anexar evidências. Para repetir a checagem localmente, após
instalar a dependência do Playwright indicada acima:

```sh
npx playwright install webkit
bash .github/scripts/build_public_site.sh
npx playwright test --config=playwright.webkit.config.cjs
```

### Verificar os estilos públicos

Rode `python3 .github/scripts/check_public_css.py` antes de abrir o PR. A
publicação também confere as folhas no pacote final. Se a verificação apontar
Base64, envie o conteúdo original do arquivo como texto UTF-8. Em integrações
com GitHub, confira se o método já codifica o conteúdo antes de usar Base64.
A verificação não altera arquivos nem substitui os testes no navegador.

### Orçamento da primeira visita

A suíte Playwright mede a primeira abertura em Chromium, com viewport de 390 × 844, sem interação e sem cache. No cenário sem interação, o Creator tem teto de **110 KiB fora da arte inicial e 92 KiB de arte**; o Modo Pro, **122 KiB fora da arte inicial e 102 KiB de arte**. Os tetos são de 18 e 14 requisições respectivamente, sem contar até quatro recursos de arte inicial. No Modo Pro, o teto total de 224 KiB também vale no teste com WebGL ligado. A cidade, o caderno, o freio, a estrada, a busca e a navegação rápida só são pedidos quando a rolagem se aproxima. O boneco em 3D chega depois da abertura e fica fora dessa conta: são 29 KiB, contando a geometria que ele divide com as outras cenas. O tamanho é medido antes da compressão. As duas páginas precisam abrir sem iframes nem chamadas de terceiros nesse cenário. Links externos e ações escolhidas pelo visitante ficam fora da medição.

No [teste de referência de 26/12/2026](https://github.com/GabrielTeodoro7/meu-site/actions/runs/51981888444), foram **199.101 bytes em 16 requisições** no Creator com movimento reduzido, e **202.762 bytes em 10 requisições** no Modo Pro. O quarto com WebGL tem teto separado de 395 KiB em `tests/creator-quarto-webgl.spec.js`. São medições de teste antes de compressão, não notas do Lighthouse nem dados de visitantes em produção.

### Entradas animadas em telas largas

Edite `desktop-motion.css` para as animações do topo e das seções que entram
ao rolar no Creator. Depois do primeiro gesto, as seções do quarto seguem
`assets/serra/quarto.css`, sem essas entradas. A Rodada 43 já está nessa folha (inclusive Reflexo e
Memória), não em `styles.css`. Não copie esses efeitos para uma folha
compartilhada: mesmo dentro de uma regra de largura, o CSS compartilhado é
baixado por celulares. O Creator só solicita `desktop-motion.css` a partir
de 701 px, e os efeitos respeitam a preferência por movimento reduzido.
Confira `tests/touch-feedback.spec.js` e a margem indicada no teste de
orçamento antes de enviar o PR.
