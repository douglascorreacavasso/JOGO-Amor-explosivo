# Amor Explosivo — dica geométrica de laboratório R06

Experimento opt-in para navegador/jogo **virtual**. Estuda apenas as relações geométricas de plataformas estáticas e sugere, no laboratório, um índice de plataforma compatível com o percurso mais curto no modelo. Não toca controles, NPCs, ações, metas do personagem, regras do jogo ou saves. Não entra na interface do jogo nem se aplica a navegação real.

A bancada usa o gerador e a alcançabilidade do jogo (`buildLevel` e `computeReachable`) mais o GEP original para registrar episódios sintéticos. A memória funciona por faixa de vão, largura e desnível; as probabilidades assumem suavização e exigem exemplos. A dica só é emitida após verificação geométrica de uma etapa de percurso mínimo. Plataformas móveis ou que piscam são excluídas. O modelo é aproximação da geometria do jogo: não é prova de salto físico, obstáculos dinâmicos, terreno transitável ou sucesso de uma partida.

## Resultado verificável

- Treino: 12 fases × duas seeds, 481 observações, 144 episódios GEP e 877 arestas. Reserva: outras 12 fases × duas seeds nunca usadas no treino; 144 origens elegíveis.
- Baseline forte: ordenação determinística por menor vão, desnível e índice estável, com o mesmo verificador geométrico de rota ótima.
- Controle e candidato entregaram os mesmos **1.388 passos teóricos** somados. Para encontrar uma opção ótima, a ordenação determinística precisou de **194** checagens de candidatos, contra **296** da aprendida. A métrica conta verificações no ranking, não tempo de CPU nem custo da construção do grafo.
- Abstenção do opt-out e de cenário móvel passou em teste; nenhuma das 144 origens estáticas elegíveis exigiu abstenção. Verificadas memória congelada na reserva e ausência de modificação de plataformas.
- Regressão geométrica original: níveis 1–200, zero topos inalcançáveis segundo a avaliação original. Não executei o restante da suíte de desempenho ou de jogabilidade. Windows, telefone, interface e instalador não foram homologados.

O candidato fica em laboratório, **sem promoção**. Para repetir a bancada: `node testes/bancada-geometria-r06.cjs` na raiz (Node 24.24.0). A execução usou fontes do commit original em memória, com a adaptação DOM de teste existente, sem abrir uma partida interativa. Veja [resultado completo](DICA-GEOMETRICA-R06.json).
