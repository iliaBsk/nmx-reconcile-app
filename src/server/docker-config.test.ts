// @vitest-environment node
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

describe('docker assets', () => {
  const projectRoot = resolve(import.meta.dirname, '../..');

  it('provides Docker runtime files for local deployment', () => {
    const dockerfilePath = resolve(projectRoot, 'Dockerfile');
    const composePath = resolve(projectRoot, 'docker-compose.yml');
    const dockerignorePath = resolve(projectRoot, '.dockerignore');

    expect(existsSync(dockerfilePath)).toBe(true);
    expect(existsSync(composePath)).toBe(true);
    expect(existsSync(dockerignorePath)).toBe(true);

    const dockerfile = readFileSync(dockerfilePath, 'utf8');
    const compose = readFileSync(composePath, 'utf8');
    const dockerignore = readFileSync(dockerignorePath, 'utf8');

    expect(dockerfile).toContain('FROM node:22');
    expect(dockerfile).toContain('npm ci');
    expect(dockerfile).toContain('npm run build');
    expect(dockerfile).toContain('CMD ["npm", "start"]');

    expect(compose).toContain('services:');
    expect(compose).toContain('numix-maintenance:');
    expect(compose).toContain('ports:');
    expect(compose).toContain('3000:3000');

    expect(dockerignore).toContain('node_modules');
    expect(dockerignore).toContain('dist');
  });
});
