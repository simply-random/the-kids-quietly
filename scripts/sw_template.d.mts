export const CACHE_PREFIX: string;
export function buildServiceWorkerSource(options: {
  version: string;
  precacheUrls: string[];
  hubBase: string;
}): string;
