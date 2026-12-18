import adapter from '@sveltejs/adapter-auto';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/** @type {import('@sveltejs/kit').Config} */
const config = {
	// Consult https://kit.svelte.dev/docs/integrations#preprocessors
	// for more information about preprocessors
	preprocess: vitePreprocess(),

	kit: {
		// adapter-auto only supports some environments, see https://kit.svelte.dev/docs/adapter-auto for a list.
		// If your environment is not supported, or you settled on a specific environment, switch out the adapter.
		// See https://kit.svelte.dev/docs/adapters for more information about adapters.
		adapter: adapter()
	}
};

export default config;


//Esta página não é uma interface visual; `svelte.config.js` configura o projeto SvelteKit.

// `vitePreprocess()` permite usar recursos como TypeScript, SCSS e sintaxes adicionais nos componentes Svelte.

// `adapter-auto()` seleciona automaticamente o adaptador de implantação apropriado para o ambiente, como Vercel, Netlify, Cloudflare ou servidor Nde.
 //`kit.adapter` define como a aplicação será preparada para publicação.
// `//export default config` disponibiliza essas configurações ao SvelteKit.

//Em resumo, ele prepara o projeto para desenvolvimento e escolhe automaticamente a melhor forma de gerar a versão publicada da aplicação.