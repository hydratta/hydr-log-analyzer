# BrF1 Log Analyzer 🏁

Jogue os logs de corrida do **rFactor 1** e veja tudo o que aconteceu: quem andou mais rápido, quem pegou quantas punições, quem ficou pelo caminho e como a corrida se desenrolou volta a volta.

É feito para a gente da liga, e roda direto no navegador. Sem instalar nada, sem cadastro, e nenhum arquivo sai do seu computador.

## Como usar

1. Abra o site da ferramenta.
2. Arraste os arquivos `.xml` para a tela (ou clique para escolher). Pode mandar vários de uma vez, de treino, classificação, warmup e corrida, tudo junto.
3. Clique em **Analisar Logs**.

Os logs ficam na pasta do jogo: `UserData\LOG\Results\`.

## O que dá para fazer

### Organização dos arquivos
- **Agrupamento por evento:** os arquivos da mesma rodada ficam juntos, com o nome da etapa em cima (ex.: "Rnd 08 - Sentul"), em ordem de horário.
- **Restarts vazios escondidos:** arquivos sem nenhuma volta (aqueles restarts que deram errado) ficam ocultos. Use o botão **"Mostrar vazios"** se quiser vê-los.
- **Avisos automáticos:** a ferramenta avisa quando uma sessão está vazia ou quando a corrida foi interrompida, com quantas voltas o líder completou.

### Dentro de cada sessão
- **🏆 Classificação:** tabela com posição, ganhos ou perdas de posições em relação ao grid, melhor volta, volta ideal, consistência, voltas lideradas e paradas. Clique em um piloto para ver as voltas dele. Você também pode buscar pelo nome ou número do carro, e ordenar clicando no cabeçalho.
- **📊 Gráficos:** tempo médio, voltas lado a lado, voltas mais rápidas, consistência, progresso das posições e gaps da corrida, tempo de cada volta, stints de pneu, paradas nos boxes e consumo de combustível. Passe o mouse sobre o gráfico para ver os detalhes de cada volta.
- **💬 Chat:** as mensagens do servidor, com entradas e saídas.
- **⚠️ Incidentes:** as batidas, com severidade, tipo e piloto envolvido. Dá para filtrar por gravidade e ordenar por tempo ou severidade.
- **🚨 Penalidades:** as punições aplicadas na sessão.
- **📋 Resumo da sessão:** um resumo em texto com os destaques da corrida. Você pode escolher quais pilotos entram na análise, por exemplo só os que terminaram.

### Ferramentas extras
- **⚖️ Comparar pilotos:** escolha dois pilotos e compare lado a lado resultado, ritmo, consistência, paradas e assistências usadas.
- **🔀 Comparar sessões:** quando o arquivo tem mais de uma sessão, uma tabela mostra o melhor tempo de cada piloto em cada sessão, lado a lado.
- **🏁 Simulador de Grid:** monte uma classificação "e se". Você pode:
  - aplicar punições de tempo (+segundos) ou de posição (descer X posições);
  - configurar o sistema de pontos e marcar se a volta mais rápida vale ponto extra;
  - ver lado a lado a posição oficial e a simulada, e a tabela se reorganiza sozinha.
  - Atenção: o simulador não altera o arquivo, só mostra a simulação na tela.
- **🎨 Níveis de severidade:** ajuste os limites que definem o que é um incidente leve, moderado ou grave.
- **📸 Salvar Imagem:** gera uma imagem da classificação da sessão que você está vendo, pronta para postar no Discord ou no grupo da liga.

### Detalhes que ajudam na leitura
- **IA:** pilotos e voltas controlados pela IA aparecem marcados, e essas voltas não entram nos recordes.
- **Assistências:** as ajudas usadas (controle de tração, ABS, direção, freio, troca automática, entrada automática nos boxes) aparecem como etiquetas.
- **Acentos:** nomes e mensagens com acentos aparecem certinho, mesmo nos logs com a codificação antiga do rFactor.
- **Configurações do servidor:** falha mecânica, dano, consumo, pneus e setup fixo aparecem no topo, para você saber as regras da corrida.

## Idioma 🌐

O site está em **português (Brasil)** e em **inglês**. Ele escolhe sozinho o idioma do seu navegador (se o navegador estiver em português, mostra português; em qualquer outro idioma, mostra inglês). Para trocar, é só clicar no botão **🌐 English** / **🌐 Português** (fica na tela inicial e no topo). A sua escolha fica salva no navegador.

## Problemas comuns

- **"Nenhuma sessão encontrada":** confira se o arquivo é do rFactor 1 e se é um `.xml` da pasta `Results`.
- **Um arquivo some da barra de abas:** provavelmente é um restart vazio. Clique em **"Mostrar vazios"**.
- **Algo não aparece ou a tela está estranha depois de uma atualização do site:** aperte **Ctrl + F5** para recarregar sem cache.

Dúvidas, ideias ou erros? Fale com quem administra a liga. 🏎️
