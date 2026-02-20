# Fractal Lab (Web)

Gerador de fractal em tempo real com foco em **desempenho** e **zoom infinito fluido**.

## Recursos

- Mandelbrot, Julia e Burning Ship.
- Mudança instantânea de iterações, zoom, centro, escape e paleta.
- Animação de zoom infinito (in/out) + oscilação.
- Renderização otimizada:
  - cálculo em **Web Worker** (não trava a UI);
  - renderização **progressiva** (preview + refinamento final);
  - cancelamento de render antigo quando uma configuração muda.

## Como executar

### Windows

1. Dê duplo clique em `iniciar-fractal.bat`.
2. Abra `http://localhost:8000` no navegador.

### Linux/macOS

```bash
python3 -m http.server 8000
```

Depois abra `http://localhost:8000`.
