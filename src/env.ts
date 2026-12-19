import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	PUBLIC_API_BASE_URL: {
		public: true
	},
	PUBLIC_APP_NAME: {
		public: true
	},
	PUBLIC_APP_DESCRIPTION: {
		public: true
	}
});
