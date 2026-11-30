// JWT_SECRET이 없거나 예전 기본값이면 서버가 뜨지 않아야 한다.
// 모듈을 불러오는 순간의 동작이라 매번 새 node 프로세스로 확인한다. 실제 DB에는 연결하지 않는다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const backendDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OLD_DEFAULT = 'change_me_in_production';
// 값을 미리 넣어 두면 dotenv가 backend/.env의 실제 DB 주소로 덮어쓰지 않는다. 이 포트는 바로 연결이 거부된다.
const UNREACHABLE_MONGO = 'mongodb://127.0.0.1:1/test?serverSelectionTimeoutMS=200';
const VALID_SECRET = 'test-only-secret-0123456789abcdef0123456789abcdef';

// 빈 폴더에서 실행해 개발자의 backend/.env가 결과에 영향을 주지 않게 한다.
function loadModule(file, { jwtSecret, dotenv } = {}) {
  const cwd = mkdtempSync(path.join(tmpdir(), 'parking-jwt-'));
  try {
    if (dotenv) writeFileSync(path.join(cwd, '.env'), dotenv);

    const env = { ...process.env, MONGO_URI: UNREACHABLE_MONGO };
    delete env.JWT_SECRET;
    delete env.NODE_TEST_CONTEXT;
    if (jwtSecret !== undefined) env.JWT_SECRET = jwtSecret;

    const url = pathToFileURL(path.join(backendDir, file)).href;
    const result = spawnSync(
      process.execPath,
      ['--input-type=module', '-e', `await import(${JSON.stringify(url)}); console.log('LOADED');`],
      { cwd, env, encoding: 'utf8', timeout: 20000 }
    );
    return { ...result, output: `${result.stdout}${result.stderr}` };
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}

function assertRefused(result) {
  assert.notEqual(result.status, 0, `서버가 시작되면 안 된다:\n${result.output}`);
  assert.match(result.output, /JWT_SECRET/);
  assert.doesNotMatch(result.output, /LOADED/);
}

test('JWT_SECRET이 없으면 앱을 시작하지 않는다', () => {
  assertRefused(loadModule('app.js'));
});

test('JWT_SECRET이 공백뿐이면 앱을 시작하지 않는다', () => {
  assertRefused(loadModule('app.js', { jwtSecret: '   ' }));
});

test('JWT_SECRET이 예전 기본값이면 앱을 시작하지 않는다', () => {
  assertRefused(loadModule('app.js', { jwtSecret: OLD_DEFAULT }));
});

test('JWT_SECRET이 있으면 앱을 시작한다', () => {
  const result = loadModule('app.js', { jwtSecret: VALID_SECRET });
  assert.equal(result.status, 0, result.output);
  assert.match(result.output, /LOADED/);
});

for (const entry of ['server.js', 'lambda.js']) {
  test(`${entry}는 .env의 JWT_SECRET을 읽은 뒤 앱을 불러온다`, () => {
    const result = loadModule(entry, { dotenv: `JWT_SECRET=${VALID_SECRET}\n` });
    assert.equal(result.status, 0, result.output);
    assert.match(result.output, /LOADED/);
  });
}
