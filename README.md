# Treino de Mira 3D

Jogo de treino de precisão em **3D**: bolinhas (esferas) aparecem no espaço 3D e você usa a mira e a pistola para acertá-las. Desenvolvido com **Three.js**.

## Como jogar

1. Abra o arquivo `index.html` no navegador (Chrome, Firefox, Edge).
2. Clique em **Iniciar**.
3. **Mire** com o mouse e **clique** para disparar nas bolinhas 3D.
4. Cada acerto soma pontos; bolinhas menores dão bônus extra.
5. A partida dura **1 minuto**. Ao final, você vê pontuação, acertos, erros e precisão.

## Controles

- **Mouse** – movimenta a mira (cursor verde).
- **Clique esquerdo** – disparo (detecção por raycast 3D).

## Tecnologia

- **Three.js** – renderização 3D (WebGL), câmera em primeira pessoa, esferas como alvos e pistola 3D fixa à câmera.
- **Raycaster** – disparo: um raio sai da câmera na direção do clique; o primeiro alvo atingido é removido e conta ponto.

## Estrutura do projeto

```
Game/
├── index.html        # Página principal (inclui Three.js via CDN)
├── css/
│   └── style.css     # Estilos e HUD
├── js/
│   └── game.js       # Lógica 3D (cena, alvos, pistola, raycast)
└── README.md
```

## Execução

- **Local:** dê duplo clique em `index.html` ou arraste o arquivo para o navegador.
- **Servidor (recomendado para 3D):** alguns navegadores restringem recursos em `file://`. Use um servidor local (ex.: Live Server no VS Code) e abra a URL gerada.

## Personalização

No início de `js/game.js` o objeto `CONFIG` permite ajustar:

- `targetCount` – quantidade de bolinhas na tela.
- `targetMinRadius` / `targetMaxRadius` – tamanho dos alvos em unidades 3D.
- `spawnArea` – região onde as bolinhas aparecem: `{ x: [min, max], y: [min, max], z: [min, max] }`.
- `spawnIntervalMs` – intervalo (ms) para surgir novas bolinhas.
- `roundDurationMs` – duração da partida em ms (padrão: 60 s).
- `pointsPerHit` – pontos por acerto.
- `pointsBonusSmall` – bônus por acertar bolinha pequena.

---

Desenvolvido para treino de mira e precisão em 3D. Divirta-se.
