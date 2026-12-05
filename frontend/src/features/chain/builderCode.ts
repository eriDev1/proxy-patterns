import type { Layer, SourceDescription } from '#/features/sources/types'

const value = (layer: Layer, key: string) =>
  layer.settings.find((setting) => setting.key === key)?.value

const CALLS: Partial<Record<string, (layer: Layer) => string>> = {
  LatencyProxy: (layer) => `.delay(${value(layer, 'delayMs')})`,
  MetricsProxy: (layer) => `.metrics('${layer.label}')`,
  RateLimitProxy: (layer) =>
    `.rateLimit(${value(layer, 'requestsPerSecond')}, ${value(layer, 'burst')})`,
  AccessProxy: (layer) =>
    `.requireOwner('${layer.label.replace('owner: ', '')}')`,
  CacheProxy: (layer) =>
    `.cache({ ttlMs: ${value(layer, 'ttlMs')}, evictionPolicy: '${value(layer, 'evictionPolicy')}' })`,
}

export function builderCode(source: SourceDescription): string {
  const calls = [...source.layers]
    .reverse()
    .map((layer) => `  ${CALLS[layer.kind]?.(layer) ?? ''}`)
  return [
    `new ProxyChain(info, new ${source.origin}(...))`,
    ...calls,
    '  .build()',
  ].join('\n')
}
