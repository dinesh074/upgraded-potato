import eslintConfigNext from "eslint-config-next";
import tseslint from "typescript-eslint";

const eslintConfig = [
  { ignores: ["android/**", "ios/**", "mobile/**"] },
  ...eslintConfigNext,
  {
    // The custom rule lives in a separate config object, so the plugin that
    // provides it must be registered here too — otherwise ESLint fails with
    // "could not find plugin @typescript-eslint".
    files: ["**/*.ts", "**/*.tsx"],
    plugins: {
      "@typescript-eslint": tseslint.plugin,
    },
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
    },
  },
];

export default eslintConfig;

