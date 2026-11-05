import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = [
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // Export estático: o que depende do navegador (localStorage, matchMedia, Math.random) só entra no estado depois
      // da hidratação, para o HTML gerado bater com o do cliente. Fica como aviso, não como erro.
      "react-hooks/set-state-in-effect": "warn",
    },
  },
  { ignores: [".next/**", "out/**", "build/**", "next-env.d.ts"] },
];

export default eslintConfig;
