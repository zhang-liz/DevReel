const INVISIBLE_ENV_CHARS = /[\u200B-\u200D\uFEFF]/g;

export function cleanEnvSecret(value: string | undefined) {
  return value?.replace(INVISIBLE_ENV_CHARS, "").trim();
}
