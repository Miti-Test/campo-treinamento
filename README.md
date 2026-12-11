# Arena Mini

Jogo de tiro em terceira pessoa para navegador (Three.js), com controles de toque para celular.

Jogue em: https://miti-test.github.io/campo-treinamento/

## Modos
- **Campo de treinamento**: ondas de zumbis e feras saindo de 4 portais.
- **Sobrevivência com amigos** (multiplayer): as mesmas ondas, jogando junto. Quem morre volta na próxima onda.
- **Mata-mata em equipe** e **Todos contra todos**: com loja de armas (dinheiro por abate).
- **Zumbis 3×3**: humanos contra zumbis (normal, tanque, corredor e cuspidor), em rodadas.
- **Capturar a bandeira**, **Domínio** (pontos A, B e C), **Caça ao rei** e **Infecção**.
- Todos os modos funcionam contra bots ou no multiplayer (sala com código, via PeerJS).

## Mapas
- **Praia** e **Prédio** (3 andares, passagens secretas).
- Mapas grandes: **Navio** (cais, contêineres, porão e ponte de comando), **Neve** (lago congelado que escorrega, cabanas, torre de rádio e hangar) e **Shopping** (2 andares, escadas rolantes, lojas ligadas por passagens).

## Armas
Separadas por categoria: pistolas, fuzis, snipers, escopetas (12) e explosivos, além de armas brancas e granadas.

## Arquivos
- `index.html`, `style.css`: telas e interface
- `js/game.js`: o jogo
- `js/three.min.js` (r128) e `js/peerjs.min.js` (1.5.4): bibliotecas
