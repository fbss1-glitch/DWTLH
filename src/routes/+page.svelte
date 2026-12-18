<script lang="ts">
	import { onMount } from 'svelte';

	let tituloDoJogo: string = 'THE LAST HERO';
	let idioma: 'en' | 'pt' = 'en';

	const textos = {
		en: {
			titulo: 'THE LAST HERO',
			subtitulo: 'A KINGDOM IN DARKNESS. A HERO RISES.',
			play: 'PLAY',
			about: 'ABOUT',
			mensagem: 'YOUR JOURNEY BEGINS HERE'
		},

		pt: {
			titulo: 'O ÚLTIMO HERÓI',
			subtitulo: 'UM REINO NAS TREVAS. UM HERÓI SE ERGUE.',
			play: 'JOGAR',
			about: 'SOBRE',
			mensagem: 'SUA JORNADA COMEÇA AQUI'
		}
	};

	$: texto = textos[idioma];

	function mudarIdioma(novoIdioma: 'en' | 'pt') {
		idioma = novoIdioma;

		localStorage.setItem('idioma-jogo', novoIdioma);
	}

	onMount(() => {
		const idiomaSalvo = localStorage.getItem('idioma-jogo');

		if (idiomaSalvo === 'en' || idiomaSalvo === 'pt') {
			idioma = idiomaSalvo;
		}
	});
</script>

<div class="pagina-inicial">
	<!-- SELETOR DE IDIOMA -->
	<div class="seletor-idioma">
		<button type="button" on:click={() => mudarIdioma('pt')}>
			<img src="https://flagcdn.com/w160/br.png" alt="Bandeira do Brasil" />
			<span>PORTUGUÊS</span>
		</button>

		<button type="button" on:click={() => mudarIdioma('en')}>
			<img src="https://flagcdn.com/w160/us.png" alt="Bandeira dos Estados Unidos" />
			<span>ENGLISH</span>
		</button>
	</div>

	<!-- TÍTULO DO JOGO -->
	<header>
		<div class="linha-decorativa"></div>
		<h1>{texto.titulo}</h1>
		<div class="linha-decorativa"></div>
		<p class="subtitulo">
			{texto.subtitulo}
		</p>
	</header>

	<!-- BOTÕES DO MENU -->
	<div class="botoes-menu">
		<a class="menu" href="/jogar"> {texto.play}</a>
		<a class="menu" href="/sobre">{texto.about}</a>
	</div>
	<!-- MENSAGEM INFERIOR -->
	<footer class="rodape">
		<span>◆</span>

		<p>
			{texto.mensagem}
		</p>

		<span>◆</span>
	</footer>
</div>

<style>
	/* apenas a disposição da página; os botões vêm do global.css */
	.pagina-inicial {
		width: 100%;
		min-height: 100vh;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: space-between;
		padding: 10px 10px;
		box-sizing: border-box;
	}

	/* título do jogo: mesma cara dos botões do menu */
	.pagina-inicial header {
		width: fit-content;
		margin: 1px auto 0;
		padding: 8px 18px;
		background-color: #575761;
		border: 3px solid rgb(200, 191, 42);
	}

	.pagina-inicial h1 {
		font-size: clamp(25px, 8vw, 70px);
		color: #f0cd08;
		letter-spacing: 2px;
		text-shadow: 1px 1px 0 rgb(100, 98, 98);
		white-space: nowrap;
	}
	/* TÍTULO PRINCIPAL */
	.pagina-inicial header h1 {
		font-family: Georgia, 'Times New Roman', serif;
		font-size: clamp(38px, 6vw, 68px);
		font-weight: bold;
		letter-spacing: 5px;
		text-transform: uppercase;

		background: linear-gradient(
			to bottom,
			#ffffff 0%,
			#d8d4d6 25%,
			#8a8187 50%,
			#d8d4d6 75%,
			#696169 100%
		);
		-webkit-background-clip: text;
		background-clip: text;
		color: transparent;

		text-shadow:
			0 3px 3px rgba(0, 0, 0, 0.95),
			0 0 10px rgba(255, 255, 255, 0.12);

		filter: drop-shadow(0 4px 5px rgba(0, 0, 0, 0.95));
	}
	/* === MENU MEDIEVAL === */

	.pagina-inicial .botoes-menu {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 22px;
		margin-top: auto;
		padding: 25px 0;
	}

	.pagina-inicial .botoes-menu a.menu {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;

		width: 250px;
		min-height: 64px;
		box-sizing: border-box;
		padding: 12px 40px;
		margin: 0 auto;

		background: linear-gradient(180deg, #292b32 0%, #18191d 45%, #0a0808 100%);

		border: 3px solid #696169;
		border-radius: 3px;

		color: #d8d4d6;

		font-family: Georgia, 'Times New Roman', serif;
		font-size: 20px;
		font-weight: bold;
		letter-spacing: 4px;

		text-align: center;
		text-decoration: none;
		text-transform: uppercase;

		box-shadow:
			inset 0 1px 4px rgba(255, 255, 255, 0.08),
			inset 0 -8px 12px rgba(0, 0, 0, 0.8),
			0 0 0 1px #030303,
			0 6px 15px rgba(0, 0, 0, 0.9);

		text-shadow: 0 2px 3px rgba(0, 0, 0, 0.9);

		transition: all 0.3s ease;
	}

	/* Ornamentos laterais */
	.pagina-inicial .botoes-menu a.menu::before {
		content: '❖';
		position: absolute;
		left: 14px;

		color: #8a8187;
		font-size: 12px;
	}

	.pagina-inicial .botoes-menu a.menu::after {
		content: '❖';
		position: absolute;
		right: 14px;

		color: #8a8187;
		font-size: 12px;
	}

	/* Efeito ao passar o mouse */
	.pagina-inicial .botoes-menu a.menu:hover {
		background: linear-gradient(180deg, #641b20 0%, #351215 45%, #0a0808 100%);

		border-color: #9e252c;

		color: #ffffff;

		transform: scale(1.04);

		box-shadow:
			0 0 12px rgba(158, 37, 44, 0.45),
			inset 0 0 12px rgba(158, 37, 44, 0.15),
			0 6px 18px rgba(0, 0, 0, 0.95);
	}

	/* Depois de visitar o link */
	.pagina-inicial .botoes-menu .menu:visited {
		color: #d8d4d6;
	}

	/* ===  AJUSTES PARA CELULAR  === */

	@media (max-width: 600px) {
		.pagina-inicial header h1 {
			font-size: 34px;
			letter-spacing: 2px;
		}

		.pagina-inicial .botoes-menu {
			gap: 18px;
			margin-top: auto;
			padding: 25px 0;
		}

		.pagina-inicial .botoes-menu a.menu {
			width: 220px;
			min-height: 58px;
			font-size: 17px;
			letter-spacing: 3px;
		}
	}
	/* SELETOR DE IDIOMA */

	.seletor-idioma {
		position: absolute;
		top: 25px;
		right: 30px;
		display: flex;
		flex-direction: column;
		gap: 12px;
		width: 180px;
		z-index: 10;
	}

	.seletor-idioma button {
		position: relative;
		display: flex;
		align-items: center;
		gap: 10px;

		width: 100%;
		min-height: 58px;
		padding: 10px 14px;

		background: linear-gradient(180deg, #292b32 0%, #18191d 45%, #0a0808 100%);

		border: 3px solid #696169;
		border-radius: 3px;

		color: #d8d4d6;

		font-family: Georgia, 'Times New Roman', serif;
		font-size: 13px;
		font-weight: bold;
		letter-spacing: 1px;

		box-shadow:
			inset 0 1px 4px rgba(255, 255, 255, 0.08),
			inset 0 -8px 12px rgba(0, 0, 0, 0.8),
			0 0 0 1px #030303,
			0 5px 15px rgba(0, 0, 0, 0.9);

		cursor: pointer;
		transition: all 0.3s ease;
	}

	/* Bandeiras */
	.seletor-idioma button img {
		width: 40px;
		height: 28px;
		object-fit: cover;

		border: 1px solid #696169;
		box-shadow: 0 2px 4px rgba(0, 0, 0, 0.8);
	}

	/* Texto */
	.seletor-idioma button span {
		flex: 1;
		text-align: center;
		color: #d8d4d6;
		text-shadow: 0 2px 3px rgba(0, 0, 0, 0.9);
	}

	/* Efeito vermelho ao passar o mouse */
	.seletor-idioma button:hover {
		background: linear-gradient(180deg, #641b20 0%, #351215 45%, #0a0808 100%);

		border-color: #9e252c;
		color: #ffffff;

		transform: scale(1.03);

		box-shadow:
			0 0 12px rgba(158, 37, 44, 0.45),
			inset 0 0 12px rgba(158, 37, 44, 0.15),
			0 5px 15px rgba(0, 0, 0, 0.95);
	}

	/* Ajustes para celular */
	@media (max-width: 600px) {
		.seletor-idioma button {
			min-height: 55px;
			gap: 10px;
			padding: 7px 10px;
			font-size: 12px;
		}

		.seletor-idioma button img {
			width: 48px;
			height: 32px;
		}
	}
	@media (max-width: 600px) {
		.pagina-inicial h1 {
			white-space: normal;
			font-size: clamp(20px, 10vw, 48px);
		}

		.pagina-inicial header {
			padding: 10px 20px;
			margin-top: 12px;
		}
	}
</style>
