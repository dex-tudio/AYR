import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { PreviewLedger } from '../ledger/preview.ts';
import { ledgerService as nativeService } from '../ledger/service.ios.ts';

test('preview returns fake exact money and metadata without native access', async () => {
  const state = await new PreviewLedger().getSnapshot();
  assert.equal(state.ledger?.current.total, '32400');
  assert.equal(state.ledger?.phrase, '오늘 좀 쓰는데?');
  assert.equal(state.ledger?.settings.identity, 'worker');
  assert.equal(typeof state.metadata.maximumMoney, 'string');
});
test('reception failure shows an ignored call without adding to the total', async () => {
  const state = await new PreviewLedger('receptionFailure').getSnapshot();
  assert.equal(state.ledger?.lastAttempt?.status, 'ignored');
  assert.equal(state.ledger?.lastAttempt?.message, '지원하는 결제 문자가 아니어서 지출에 더하지 않았어요.');
  assert.equal(state.ledger?.current.total, '32400');
});
test('the preview tools exist only behind the web boundary', () => {
  const read = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');
  assert.doesNotMatch(read('src/preview/PreviewTools.ios.tsx'), /service\.web|preview\.ts|ledger\/preview/);
  assert.doesNotMatch(read('app/_layout.tsx'), /service\.web|ledger\/preview/);
  assert.doesNotMatch(read('src/components/LockScreenPreview.web.tsx'), /service\.web|ledger\/preview|PreviewTools/);
  assert.doesNotMatch(read('src/components/LockScreenPreview.ios.tsx'), /react-native|FitAmount/);
});
test('the design preview copies the widget texts of the Swift source', () => {
  const read = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');
  const swift = read('iOS/Widgets/AYRWidgets.swift');
  const preview = read('src/components/LockScreenPreview.web.tsx');
  for (const text of ['날짜가 바뀌었어요 · 앱에서 새로고침', '앱에서 기록 확인', 'AYR에서 시작하기', '내 지갑', '거래정지', '▼']) {
    assert.ok(swift.includes(text), `Swift widget lost "${text}"`);
    assert.ok(preview.includes(text), `preview lost "${text}"`);
  }
});
test('read failure does not turn into a successful zero', async () => {
  const service = new PreviewLedger('readFailure');
  const state = await service.getSnapshot();
  assert.equal(state.ledger, null);
  assert.ok(state.error?.message);
});
test('read failure once recovers on the next read', async () => {
  const service = new PreviewLedger('readFailureOnce');
  assert.equal((await service.getSnapshot()).ledger, null);
  const retried = await service.getSnapshot();
  assert.equal(retried.error, null);
  assert.equal(retried.ledger?.current.total, '32400');
});
test('first start remains distinguishable from configured zero', async () => {
  assert.equal((await new PreviewLedger('firstStart').getSnapshot()).ledger?.onboardingCompleted, false);
  assert.equal((await new PreviewLedger('empty').getSnapshot()).ledger?.current.total, '0');
});
test('maximum scenario carries the full-width money string without precision loss', async () => {
  const state = await new PreviewLedger('maximum').getSnapshot();
  assert.equal(state.ledger?.current.total, state.metadata.maximumMoney);
  assert.equal(state.ledger?.current.total, '25200470046051300');
  assert.deepEqual(state.ledger?.current.approvals, ['25200470046051300']);
});
test('native module absence is an error, never preview fallback', async () => {
  await assert.rejects(nativeService.getSnapshot(), /AYRNative/);
});
test('native preparation and CI keep workspace, bundle, app-only pods connected', () => {
  const read = (path: string) => readFileSync(path, 'utf8');
  assert.match(read('scripts/prepare-ios.sh'), /xcodegen generate --spec/);
  assert.match(read('scripts/prepare-ios.sh'), /pod _1\.17\.0_ install --deployment/);
  assert.match(read('scripts/testflight-build.sh'), /bash scripts\/prepare-ios.sh "\$overlay_spec"/);
  assert.match(read('scripts/testflight-build.sh'), /-workspace AYR.xcworkspace/);
  assert.match(read('project.yml'), /export PROJECT_ROOT="\$PROJECT_DIR"/);
  assert.match(read('project.yml'), /BUNDLE_COMMAND=export:embed/);
  assert.match(read('project.yml'), /ENABLE_USER_SCRIPT_SANDBOXING: NO/);
  const pods = read('Podfile');
  assert.equal((pods.match(/target '/g) ?? []).length, 1);
  assert.match(pods, /target 'AYR'/);
  assert.match(pods, /providerName: 'AutolinkedExpoModulesProvider.swift'/);
  assert.match(read('.github/workflows/ci.yml'), /-workspace AYR.xcworkspace/);
  assert.match(read('.github/workflows/ci.yml'), /Podfile.lock/);
  assert.doesNotMatch(read('src/ledger/service.web.ts'), /expo-modules-core|service.ios|react-native/);
  assert.doesNotMatch(read('src/ledger/service.ios.ts'), /preview/);
});

test('example records replace what the screens show and block edits, and the real fake record comes back when off', async () => {
  const service = new PreviewLedger();
  const real = await service.getSnapshot();
  assert.equal(real.demoMode, false);
  const on = await service.setDemoMode(true);
  assert.equal(on.ok, true);
  assert.equal(on.snapshot.demoMode, true);
  assert.deepEqual(on.snapshot.ledger?.current.approvals, ['4800', '9600', '18000']);
  assert.equal(on.snapshot.ledger?.settings.identity, 'worker');
  const blocked = await service.addSpending('1000', on.snapshot.ledger!.current.day);
  assert.equal(blocked.ok, false);
  assert.match(blocked.snapshot.error?.message ?? '', /예시 기록을 보는 중/);
  // A payment that arrives meanwhile goes to the real record.
  service.receive('2000');
  assert.deepEqual((await service.getSnapshot()).ledger?.current.approvals, ['4800', '9600', '18000']);
  const off = await service.setDemoMode(false);
  assert.equal(off.snapshot.demoMode, false);
  assert.deepEqual(off.snapshot.ledger?.current.approvals, [...real.ledger!.current.approvals, '2000']);
});
