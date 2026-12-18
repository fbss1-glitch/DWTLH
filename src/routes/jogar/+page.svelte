<script lang="ts">
    import { goto } from '$app/navigation'
    import { onMount } from 'svelte'
    
    // tipo para guardar as coordenadas do personagem, do objetivo e do inimigo
    class Coordenada {
        linha : number
        coluna : number

        constructor(linha = 0, coluna = 0) {
            this.linha = linha
            this.coluna = coluna
        }
    }

    // um dragão da sala: patrulha um corredor do mapa e tem vida própria
    class Inimigo {
        posicao : Coordenada
        direcao : number
        vida : number
        vidaMaxima : number
        ehBoss : boolean
        ticksDesdeGolpe : number   // conta os segundos desde o último golpe recebido
        linha : number
        colunaMinima : number
        colunaMaxima : number

        constructor(linha : number, colunaMinima : number, colunaMaxima : number, colunaInicial : number, vidaMaxima : number = VIDA_DRAGAO, ehBoss : boolean = false) {
            this.posicao = new Coordenada(linha, colunaInicial)
            this.direcao = -1
            this.vida = vidaMaxima
            this.vidaMaxima = vidaMaxima
            this.ehBoss = ehBoss
            this.ticksDesdeGolpe = 0
            this.linha = linha
            this.colunaMinima = colunaMinima
            this.colunaMaxima = colunaMaxima
        }
    }

    // representa estado do jogo, contendo o mapa e a locação do personagem, do objetivo e dos inimigos
    class EstadoJogo {
        posicaoPersonagem : Coordenada
        posicaoObjetivo : Coordenada
        inimigos : Inimigo[]
        posicoesMoedas : Coordenada[]
        posicoesPocoes : Coordenada[]
        ouro : number
        vida : number
        pocoes : number
        dragoesDerrotados : number
        mapa : number[][]

        constructor(
            posicaoPersonagem = new Coordenada(),
            posicaoObjetivo = new Coordenada(),
            inimigos : Inimigo[] = [],
            posicoesMoedas : Coordenada[] = [],
            posicoesPocoes : Coordenada[] = [],
            ouro = 0,
            vida = VIDA_MAXIMA,
            pocoes = 1,
            dragoesDerrotados = 0,
            mapa: number[][] = []
        ) {
            this.posicaoPersonagem = posicaoPersonagem
            this.posicaoObjetivo = posicaoObjetivo
            this.inimigos = inimigos
            this.posicoesMoedas = posicoesMoedas
            this.posicoesPocoes = posicoesPocoes
            this.ouro = ouro
            this.vida = vida
            this.pocoes = pocoes
            this.dragoesDerrotados = dragoesDerrotados
            this.mapa = mapa
        }
    }

    // posição inicial do herói (para nascer e voltar quando for derrotado)
    const LINHA_INICIAL = 9
    const COLUNA_INICIAL = 2

    // =================================
    // REGRAS DE COMBATE E SOBREVIVÊNCIA
    // =================================
    const VIDA_MAXIMA = 100      // vida total do herói
    const VIDA_DRAGAO = 100      // vida de cada dragão (3 golpes de 34)
    const DANO_HEROI = 34        // dano do golpe de espada do herói
    const DANO_DRAGAO = 25       // dano da mordida de um dragão comum
    const CURA_POCAO = 25        // quanto cada poção recupera
    const OURO_POR_DRAGAO = 25   // recompensa por derrotar um dragão

    const VIDA_BOSS = 200        // vida do dragão BOSS (6 golpes de 34)
    const DANO_BOSS = 50         // mordida do BOSS dói o dobro
    const OURO_POR_BOSS = 100    // recompensa por vencer o BOSS
    const SEGUNDOS_REGENERACAO = 1 // segundos sem levar golpes antes de começar a se curar
    const CURA_DRAGAO_POR_SEGUNDO = 50 // HP recuperado por segundo durante a regeneração

    // cria o estado do jogo
    function inicializarJogo() : EstadoJogo {
        let personagem : Coordenada = new Coordenada(LINHA_INICIAL, COLUNA_INICIAL)

        let objetivo : Coordenada = new Coordenada(0, 2)

        // três dragões patrulhando corredores livres do mapa:
        // - o original fica no bolsão superior direito (linha 1, colunas 5 a 9)
        // - um patrulha o corredor central da expansão (linha 6, colunas 5 a 14)
        // - outro guarda a área do lago (linha 10, colunas 8 a 14)
        let dragao1 : Inimigo = new Inimigo(1, 5, 9, 9)
        let dragao2 : Inimigo = new Inimigo(6, 5, 14, 14)
        let dragao3 : Inimigo = new Inimigo(10, 8, 14, 14)
        dragao2.direcao = 1
        dragao3.direcao = 1

        // o dragão BOSS roxo fica na frente do castelo (linha 1, colunas 1 a 3):
        // ele tem o dobro da vida, morde o dobro e protege a entrada
        let dragaoBoss : Inimigo = new Inimigo(1, 1, 3, 2, VIDA_BOSS, true)

        // moedas espalhadas pelo mapa (uma delas fica na rota de um dragão!)
        // as duas últimas estão na metade nova do mapa
        let moedas : Coordenada[] = [
            new Coordenada(5, 5),
            new Coordenada(8, 8),
            new Coordenada(1, 7),
            new Coordenada(5, 14),
            new Coordenada(10, 10)
        ]

        // poções de cura escondidas pelo mapa
        let pocoes : Coordenada[] = [
            new Coordenada(2, 8),
            new Coordenada(6, 14),
            new Coordenada(9, 6)
        ]

        // mapa ampliado (12 linhas x 15 colunas): o original continua inteiro
        // e a expansão (linhas 10-11 e colunas 10-14) tem dois lagos avulsos (valor 2)
        let mapa : number[][] = [[1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
                         [1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
                         [1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
                         [1, 0, 0, 0, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1],
                         [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
                         [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0],
                         [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
                         [1, 0, 0, 0, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0],
                         [1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
                         [1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
                         [1, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0],
                         [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
                        ]

        let estado : EstadoJogo = new EstadoJogo()
        estado.posicaoPersonagem = personagem
        estado.posicaoObjetivo = objetivo
        estado.inimigos = [dragao1, dragao2, dragao3, dragaoBoss]
        estado.posicoesMoedas = moedas
        estado.posicoesPocoes = pocoes
        estado.ouro = 0
        estado.vida = VIDA_MAXIMA
        estado.pocoes = 1
        estado.dragoesDerrotados = 0
        estado.mapa = mapa

        return estado;

    }

    // devolve o herói à posição inicial e recupera toda a vida
    function reiniciarPersonagem(jogo : EstadoJogo) : void {
        jogo.posicaoPersonagem = new Coordenada(LINHA_INICIAL, COLUNA_INICIAL)
        jogo.vida = VIDA_MAXIMA
    }

    // move cada dragão vivo um passo dentro da sua patrulha, quicando nas bordas
    function moverInimigos(jogo : EstadoJogo) : void {
        for (let dragao of jogo.inimigos) {
            if (dragao.vida <= 0) continue

            // dragão ferido que fica 1 segundo sem levar golpe começa a se
            // curar aos poucos (a barra de vida sobe visivelmente a cada passo)
            if (dragao.vida < dragao.vidaMaxima) {
                dragao.ticksDesdeGolpe++

                if (dragao.ticksDesdeGolpe >= SEGUNDOS_REGENERACAO) {
                    let vidaAntes : number = dragao.vida
                    dragao.vida = Math.min(dragao.vidaMaxima, dragao.vida + CURA_DRAGAO_POR_SEGUNDO)

                    // o aviso aparece só quando a vida lota de vez
                    if (dragao.vida >= dragao.vidaMaxima && vidaAntes < dragao.vidaMaxima) {
                        mostrarMensagem(dragao.ehBoss
                            ? 'The BOSS dragon regenerated! Its health is full again.'
                            : 'A wounded dragon regenerated! Its health is full again.')
                    }
                }
            }

            let novaColuna : number = dragao.posicao.coluna + dragao.direcao

            if (novaColuna < dragao.colunaMinima || novaColuna > dragao.colunaMaxima) {
                dragao.direcao = -dragao.direcao
                novaColuna = dragao.posicao.coluna + dragao.direcao
            }

            dragao.posicao = new Coordenada(dragao.linha, novaColuna)

            // se o dragão caiu em cima do herói, dá uma mordida e volta voando
            if (dragao.posicao.linha == jogo.posicaoPersonagem.linha
                && dragao.posicao.coluna == jogo.posicaoPersonagem.coluna) {
                jogo.vida -= dragao.ehBoss ? DANO_BOSS : DANO_DRAGAO
                dragao.direcao = -dragao.direcao

                let danoRecebido = dragao.ehBoss ? DANO_BOSS : DANO_DRAGAO

                if (jogo.vida <= 0) {
                    reiniciarPersonagem(jogo)
                    mostrarMensagem('The dragons defeated you! Back to the start, with health restored.')
                } else {
                    mostrarMensagem(`The ${dragao.ehBoss ? 'BOSS dragon' : 'dragon'} attacked you! (-${danoRecebido} HP)`)
                }
            }
        }
    }

    // devolve o dragão vivo que ocupa a célula indicada, se houver
    function dragoesNaCelula(jogo : EstadoJogo, linha : number, coluna : number) : Inimigo[] {
        return jogo.inimigos.filter(dragao =>
            dragao.vida > 0
            && dragao.posicao.linha == linha
            && dragao.posicao.coluna == coluna)
    }

    // aplica o golpe do herói num dragão: fere e zera o contador de regeneração;
    // quando a vida chega a zero, o dragão é derrotado e dá ouro
    function golpearDragao(jogo : EstadoJogo, alvo : Inimigo) : void {
        alvo.vida -= DANO_HEROI
        alvo.ticksDesdeGolpe = 0

        if (alvo.vida <= 0) {
            jogo.dragoesDerrotados++
            jogo.ouro += alvo.ehBoss ? OURO_POR_BOSS : OURO_POR_DRAGAO
            mostrarMensagem(alvo.ehBoss
                ? `You defeated the BOSS dragon! (+${OURO_POR_BOSS} gold)`
                : `You defeated the dragon! (+${OURO_POR_DRAGAO} gold)`)
        } else {
            mostrarMensagem(`You wounded the ${alvo.ehBoss ? 'BOSS dragon' : 'dragon'}! Its health: ${alvo.vida}.`)
        }
    }

    // golpeia todos os dragões adjacentes ao herói (distância máxima de 1 célula)
    function atacar(jogo : EstadoJogo) : void {
        let alvos : Inimigo[] = []
        for (let di = -1; di <= 1; di++) {
            for (let dj = -1; dj <= 1; dj++) {
                if (di == 0 && dj == 0) continue
                alvos.push(...dragoesNaCelula(jogo, jogo.posicaoPersonagem.linha + di, jogo.posicaoPersonagem.coluna + dj))
            }
        }

        if (alvos.length == 0) {
            mostrarMensagem('There is no dragon nearby to attack.')
            return
        }

        for (let alvo of alvos) {
            golpearDragao(jogo, alvo)
        }
    }

    // usa uma poção do inventário para recuperar vida
    function curar(jogo : EstadoJogo) : void {
        if (jogo.pocoes <= 0) {
            mostrarMensagem('You have no potions! Look for bottles around the map.')
            return
        }

        if (jogo.vida >= VIDA_MAXIMA) {
            mostrarMensagem('Your health is already full.')
            return
        }

        jogo.pocoes--
        jogo.vida = Math.min(VIDA_MAXIMA, jogo.vida + CURA_POCAO)
        mostrarMensagem(`You drank the potion and recovered ${CURA_POCAO} HP.`)
    }

    // verifica se existe uma moeda na célula indicada
    function temMoeda(jogo : EstadoJogo, linha : number, coluna : number) : boolean {
        return jogo.posicoesMoedas.some(moeda => moeda.linha == linha && moeda.coluna == coluna)
    }

    // coleta a moeda da célula em que o herói está, somando o ouro
    function coletarMoeda(jogo : EstadoJogo) : void {
        let moedaPegada = jogo.posicoesMoedas.find(moeda => moeda.linha == jogo.posicaoPersonagem.linha && moeda.coluna == jogo.posicaoPersonagem.coluna)

        if (moedaPegada !== undefined) {
            jogo.posicoesMoedas = jogo.posicoesMoedas.filter(moeda => moeda !== moedaPegada)
            jogo.ouro++
        }
    }

    // verifica se existe uma poção na célula indicada
    function temPocao(jogo : EstadoJogo, linha : number, coluna : number) : boolean {
        return jogo.posicoesPocoes.some(pocao => pocao.linha == linha && pocao.coluna == coluna)
    }

    // coleta a poção da célula em que o herói está
    function coletarPocao(jogo : EstadoJogo) : void {
        let pocaoPegada = jogo.posicoesPocoes.find(pocao => pocao.linha == jogo.posicaoPersonagem.linha && pocao.coluna == jogo.posicaoPersonagem.coluna)

        if (pocaoPegada !== undefined) {
            jogo.posicoesPocoes = jogo.posicoesPocoes.filter(pocao => pocao !== pocaoPegada)
            jogo.pocoes++
        }
    }

    // detecta quando o personagem faz um movimento inválido
    // (fora do mapa, parede 1 ou água do lago 2)
    function houveColisao(posicao : Coordenada, jogo : EstadoJogo) : boolean {
        return (posicao.linha < 0 || posicao.coluna < 0)
            || (posicao.linha >= jogo.mapa.length || posicao.coluna >= jogo.mapa[0].length)
            || jogo.mapa[posicao.linha][posicao.coluna] != 0
    }

    // trata o evento de pressionar as teclas no teclado
    // (setas movem, espaço ataca e C usa uma poção)
    function onKeyDown(evento: KeyboardEvent) : void {
        // com a janela de vitória aberta, o jogo fica congelado
        if (vitoria) {
            evento.preventDefault()
            return
        }

        // ataque: golpeia os dragões ao redor do herói
        if (evento.code == 'Space' || evento.key == ' ') {
            evento.preventDefault()
            atacar(jogo)
            jogo = jogo
            return
        }

        // cura: bebe uma poção do inventário
        if (evento.code == 'KeyC') {
            curar(jogo)
            jogo = jogo
            return
        }

        let novaPosicao = new Coordenada()
        novaPosicao.linha = jogo.posicaoPersonagem.linha
        novaPosicao.coluna = jogo.posicaoPersonagem.coluna

        switch(evento.key) {
            case 'ArrowUp':
                novaPosicao.linha--
                break;
            case 'ArrowDown':
                novaPosicao.linha++
                break;
            case 'ArrowLeft':
                novaPosicao.coluna--
                break;
            case 'ArrowRight':
                novaPosicao.coluna++
                break;
            default:
                return
        }

        evento.preventDefault()

        // andar na direção de um dragão é o mesmo que golpeá-lo
        let dragaoNaFrente = dragoesNaCelula(jogo, novaPosicao.linha, novaPosicao.coluna)

        if (dragaoNaFrente.length > 0) {
            for (let alvo of dragaoNaFrente) {
                golpearDragao(jogo, alvo)
            }

            jogo = jogo
            return
        }

        // o castelo só se abre quando TODOS os dragões (incluindo o boss) forem derrotados
        if (novaPosicao.linha == jogo.posicaoObjetivo.linha && novaPosicao.coluna == jogo.posicaoObjetivo.coluna) {
            let restantes = jogo.inimigos.length - jogo.dragoesDerrotados

            if (restantes > 0) {
                mostrarMensagem(`The castle is sealed! Defeat all the dragons (${restantes} remaining).`)
                jogo = jogo
                return
            }

            // todos os dragões derrotados: o herói entra no castelo e vence!
            vitoria = true
            return
        }

        if(!houveColisao(novaPosicao, jogo)) {
            jogo.posicaoPersonagem = novaPosicao
            limparMensagem()

            // recolhe a moeda, se houver uma na célula
            coletarMoeda(jogo)

            // recolhe a poção, se houver uma na célula
            coletarPocao(jogo)
        }

        jogo = jogo
    }

    // dispara a mesma lógica do teclado a partir dos botões de toque:
    // cria um evento de teclado falso e entrega ao onKeyDown
    function tocar(tecla: string, codigo?: string) : void {
        onKeyDown(new KeyboardEvent('keydown', { key: tecla, code: codigo }))
    }

    // cria o objeto contendo o estado do jogo
    let jogo : EstadoJogo = inicializarJogo()

    // mensagem exibida no pop-up (fica por alguns segundos e fecha sozinha)
    let mensagem : string = ''

    // tempo em milissegundos que o pop-up fica na tela
    const DURACAO_POPUP = 3500

    // guarda o agendamento do fechamento, para cancelá-lo se chegar outra mensagem
    let timerPopup : ReturnType<typeof setTimeout>

    // mostra uma nova mensagem no pop-up e reinicia a contagem para fechá-lo
    function mostrarMensagem(texto : string) : void {
        mensagem = texto
        clearTimeout(timerPopup)
        timerPopup = setTimeout(() => mensagem = '', DURACAO_POPUP)
    }

    // fecha o pop-up imediatamente
    function limparMensagem() : void {
        mensagem = ''
        clearTimeout(timerPopup)
    }

    // controla a janela de vitória, aberta quando o herói entra no castelo
    let vitoria : boolean = false

    // recomeça a partida do zero: novo mapa, dragões de volta e herói na origem
    function jogarDeNovo() : void {
        jogo = inicializarJogo()
        vitoria = false
        limparMensagem()
    }

    // encerra a partida e volta ao menu inicial
    function voltarAoMenu() : void {
        goto('/')
    }

    // intervalo em milissegundos entre um passo e outro da patrulha do dragão
    const INTERVALO_DRAGAO = 1000

    // o dragão patrulha por conta própria, mesmo sem o herói se mover
    onMount(() => {
        const timer = setInterval(() => {
            // com a janela de vitória aberta, os dragões param de patrulhar
            if (vitoria) return

            // cada dragão vivo dá um passo na patrulha; se um deles alcançar
            // o herói, moverInimigos aplica o dano e prepara a mensagem
            moverInimigos(jogo)

            // o Svelte só redesenha com base em atribuições feitas aqui no
            // componente; como moverInimigos muta o objeto por fora,
            // precisamos avisar o Svelte manualmente
            jogo = jogo
        }, INTERVALO_DRAGAO)

        // limpa o timer ao sair da página
        return () => clearInterval(timer)
    })

</script>

<!-- cabeçalho estilo banner: brasão, título dourado e selo do reino -->
<header class="cabecalho-jogo">
    <svg class="cabecalho-brasao" viewBox="0 0 64 64" aria-hidden="true">
        <!-- espadas cruzadas atrás do escudo -->
        <g stroke="#9aa0aa" stroke-width="3" stroke-linecap="round">
            <line x1="12" y1="8" x2="52" y2="56" />
            <line x1="52" y1="8" x2="12" y2="56" />
        </g>
        <g fill="#6b7078">
            <rect x="8" y="4" width="8" height="3" rx="1" transform="rotate(45 12 8)" />
            <rect x="48" y="4" width="8" height="3" rx="1" transform="rotate(-45 52 8)" />
        </g>
        <!-- capa vermelha atrás do escudo -->
        <path d="M14 18 C8 30 10 44 20 52 L24 48 C17 41 15 30 19 21 Z" fill="#7a1420" />
        <path d="M50 18 C56 30 54 44 44 52 L40 48 C47 41 49 30 45 21 Z" fill="#7a1420" />
        <!-- escudo -->
        <path d="M32 12 L52 18 V33 C52 45 43 53 32 57 C21 53 12 45 12 33 V18 Z"
              fill="#8c1c1c" stroke="#d4af37" stroke-width="3" />
        <!-- dragão dourado estilizado no escudo -->
        <path d="M24 40 C22 34 26 29 32 29 C37 29 39 26 38 23 C41 24 43 27 42 31
                 C41 35 37 36 34 36 C30 36 28 38 29 41 C26 42 24 42 24 40 Z"
              fill="#e8b83a" />
        <circle cx="36.5" cy="24.5" r="0.9" fill="#3a0d0d" />
        <!-- coroa -->
        <path d="M23 10 L26 3 L32 8 L38 3 L41 10 Z" fill="#d4af37" stroke="#8a6a12" stroke-width="1" />
    </svg>

    <div class="cabecalho-titulos">
        <h1 class="cabecalho-titulo">The Last Hero</h1>
        <p class="cabecalho-subtitulo">The Journey Through Alefgard</p>
    </div>

    <div class="cabecalho-selo">📍 Kingdom of Alefgard</div>
</header>

<img class="cena-batalha" src="/images/cena_cavaleiro_vs_dragao.png" alt="Knight facing the dragon">

<div class="area-jogo">
    <section class="coluna-mapa">
        <table>
            {#each jogo.mapa as linha, i}
        <tr>
            {#each linha as celula, j}
                {#if dragoesNaCelula(jogo, i, j).length > 0}
                    {@const dragao = dragoesNaCelula(jogo, i, j)[0]}
                    <td class="celula celula-inimigo">
                        <img class="sprite-inimigo {dragao.ehBoss ? 'sprite-boss' : ''}"
                             class:virado-para-direita={dragao.ehBoss && dragao.direcao > 0}
                             src={dragao.ehBoss ? '/images/dragao_1x.png' : (dragao.direcao < 0 ? '/images/dragao.png' : '/images/dragaoinverto.png')}
                             alt={dragao.ehBoss ? 'BOSS Dragon' : 'Dragon'}>
                        <div class="barra-dragao">
                            <div class="barra-dragao-recheio" style="width: {(dragao.vida / dragao.vidaMaxima) * 100}%"></div>
                        </div>
                    </td>
                {:else if i == jogo.posicaoPersonagem.linha &&  j == jogo.posicaoPersonagem.coluna}
                    <td class="celula-personagem"><img src="/images/person.png" alt="Knight"></td>
                {:else if i == jogo.posicaoObjetivo.linha &&  j == jogo.posicaoObjetivo.coluna}
                    <td class="celula objetivo"></td>
                {:else if temMoeda(jogo, i, j)}
                    <td class="celula celula-moeda">
                        <svg class="sprite-moeda" viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges" aria-label="Coin">
                            <rect x="6" y="2" width="4" height="1" fill="#7a5200"/>
                            <rect x="4" y="3" width="1" height="1" fill="#7a5200"/><rect x="5" y="3" width="6" height="1" fill="#7a5200"/><rect x="11" y="3" width="1" height="1" fill="#7a5200"/>
                            <rect x="3" y="4" width="1" height="8" fill="#7a5200"/><rect x="12" y="4" width="1" height="8" fill="#7a5200"/>
                            <rect x="4" y="12" width="1" height="1" fill="#7a5200"/><rect x="5" y="12" width="6" height="1" fill="#7a5200"/><rect x="11" y="12" width="1" height="1" fill="#7a5200"/>
                            <rect x="6" y="13" width="4" height="1" fill="#7a5200"/>
                            <rect x="6" y="3" width="4" height="1" fill="#f7b500"/>
                            <rect x="5" y="4" width="6" height="1" fill="#f7b500"/>
                            <rect x="4" y="5" width="8" height="6" fill="#f7b500"/>
                            <rect x="5" y="11" width="6" height="1" fill="#f7b500"/>
                            <rect x="6" y="12" width="4" height="1" fill="#f7b500"/>
                            <rect x="5" y="4" width="3" height="2" fill="#ffe066"/>
                            <rect x="6" y="5" width="1" height="6" fill="#ffe066" opacity="0.5"/>
                            <rect x="6" y="6" width="4" height="1" fill="#d18f00"/>
                            <rect x="6" y="9" width="4" height="1" fill="#d18f00"/>
                            <rect x="7" y="7" width="2" height="2" fill="#d18f00"/>
                            <rect x="6" y="10" width="4" height="1" fill="#d18f00"/>
                        </svg>
                    </td>
                {:else if temPocao(jogo, i, j)}
                    <td class="celula celula-pocao">
                        <svg class="sprite-pocao" viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges" aria-label="Healing potion">
                            <rect x="6" y="1" width="4" height="1" fill="#8a5a2b"/>
                            <rect x="6" y="2" width="2" height="1" fill="#8a5a2b"/>
                            <rect x="6" y="3" width="4" height="1" fill="#6b8c9a"/>
                            <rect x="5" y="4" width="6" height="2" fill="#6b8c9a"/>
                            <rect x="4" y="6" width="8" height="8" fill="#cfe8f7"/>
                            <rect x="4" y="12" width="8" height="2" fill="#6b8c9a"/>
                            <rect x="5" y="8" width="6" height="4" fill="#e0202e"/>
                            <rect x="5" y="7" width="2" height="1" fill="#e0202e"/>
                            <rect x="6" y="9" width="1" height="2" fill="#ff6b6b"/>
                            <rect x="5" y="6" width="2" height="1" fill="#ffffff" opacity="0.6"/>
                        </svg>
                    </td>
                {:else if celula == 2}
                    <td class="lago"></td>
                {:else if celula == 0}
                    <td class="celula"></td>
                {:else}
                    <td class="celula bloco"></td>
                {/if}
            {/each}
        </tr>
    {/each}
        </table>

        <!-- setas de navegação por toque, logo abaixo do mapa -->
        <div class="controles-toque">
            <div class="direcoes-toque">
                <button class="botao-toque botao-cima" on:click={() => tocar('ArrowUp')} aria-label="Move up">▲</button>
                <button class="botao-toque botao-esquerda" on:click={() => tocar('ArrowLeft')} aria-label="Move left">◀</button>
                <button class="botao-toque botao-baixo" on:click={() => tocar('ArrowDown')} aria-label="Move down">▼</button>
                <button class="botao-toque botao-direita" on:click={() => tocar('ArrowRight')} aria-label="Move right">▶</button>
            </div>

            <div class="acoes-toque">
                <button class="botao-toque botao-atacar" on:click={() => tocar(' ', 'Space')}>⚔️ Attack</button>
                <button class="botao-toque botao-pocao" on:click={() => tocar('c', 'KeyC')}>🧪 Potion</button>
            </div>
        </div>
    </section>

    <aside class="painel-heroi">
        <div class="painel-titulo">🛡️ Hero</div>
        <img class="retrato-heroi" src="/images/person.png" alt="Knight portrait">

        <div class="status-linha">
            <span>❤️ Health</span>
            <span>{jogo.vida}/{VIDA_MAXIMA}</span>
        </div>
        <div class="barra-status">
            <div class="barra-vida" style="width: {(jogo.vida / VIDA_MAXIMA) * 100}%"></div>
        </div>

        <div class="status-linha"><span>🧪 Potions</span><span>{jogo.pocoes}</span></div>
        <div class="status-linha"><span>🪙 Gold</span><span>{jogo.ouro}</span></div>
        <div class="status-linha"><span>⚔️ Damage</span><span>{DANO_HEROI}</span></div>
        <div class="status-linha"><span>🐉 Dragons</span><span>{jogo.dragoesDerrotados}/{jogo.inimigos.length}</span></div>

        <ul class="controles">
            <li>⬅️ ⬆️ ⬇️ ➡️ — move</li>
            <li>Space — attack</li>
            <li>C — drink potion</li>
        </ul>
    </aside>
</div>

<a class="menu" href="/">Back to menu</a>

{#if mensagem}
    <div class="pop-up-mensagem">{mensagem}</div>
{/if}

{#if vitoria}
    <div class="janela-vitoria">
        <div class="janela-vitoria-caixa">
            <img class="janela-vitoria-cena" src="/images/castelo_1x.png" alt="Castle">
            <p class="janela-vitoria-texto">Parabéns pela conquista!<br>Você chegou ao castelo</p>
            <div class="janela-vitoria-botoes">
                <button class="botao-vitoria" on:click={jogarDeNovo}>Jogar de novo</button>
                <button class="botao-vitoria botao-vitoria-secundario" on:click={voltarAoMenu}>Voltar ao menu</button>
            </div>
        </div>
    </div>
{/if}

<svelte:window on:keydown|preventDefault={onKeyDown} />
