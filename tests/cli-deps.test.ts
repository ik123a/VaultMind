import { spawnSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

const cli = path.resolve('packages/cli/dist/index.js');
const tempDirectories: string[] = [];

afterEach(() => {
  for (const temp of tempDirectories.splice(0)) fs.rmSync(temp, { recursive: true, force: true });
});

function tempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vaultmind-cli-'));
  tempDirectories.push(dir);
  return dir;
}

function run(cwd: string, ...args: string[]) {
  return spawnSync(process.execPath, [cli, 'deps', ...args], { cwd, encoding: 'utf8', timeout: 10_000 });
}

describe('dependency inventory CLI', () => {
  it('honors --dir and saves only recognized regular files', () => {
    const dir = tempDir(), scan = tempDir();
    fs.writeFileSync(path.join(scan, 'package-lock.json'), '{}');
    fs.writeFileSync(path.join(scan, 'requirements.txt'), '');
    fs.mkdirSync(path.join(scan, 'Cargo.lock'));
    const result = run(dir, 'memo', '--dir', scan);
    expect(result.status, result.stderr).toBe(0);
    const memo = JSON.parse(fs.readFileSync(path.join(dir, '.vaultmind', 'deps-memo.json'), 'utf8'));
    expect(memo.kind).toBe('lockfile-inventory');
    expect(memo.scanned).toBe(scan);
    expect(memo.lockFiles).toEqual([
      { file: 'package-lock.json', type: 'npm' },
      { file: 'requirements.txt', type: 'pip' },
    ]);
  });

  it('rejects a missing directory argument without writing a memo', () => {
    const dir = tempDir();
    const result = run(dir, 'memo', '--dir');
    expect(result.status).toBe(2);
    expect(result.stderr).toContain('Usage:');
    expect(fs.existsSync(path.join(dir, '.vaultmind', 'deps-memo.json'))).toBe(false);
  });

  it('does not report a successful scan when there is a memo', () => {
    const dir = tempDir();
    expect(run(dir, 'memo').status).toBe(0);
    const result = run(dir, 'verify');
    expect(result.status).toBe(2);
    expect(result.stderr).toContain('Not verified:');
    expect(result.stdout).not.toContain('No blocked CVEs');
  });

  it('ships the original complete dashboard in the default build', () => {
    expect(fs.readFileSync('dashboard/dist/index.html')).toEqual(fs.readFileSync('dashboard/src/index.html'));
  });
});
