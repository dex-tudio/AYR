import { useState } from 'react';
import { Platform, Pressable, Text } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as Linking from 'expo-linking';
import type { AppSnapshot } from '../ledger/contracts';
import { simulateTestReception } from '../ledger/service';
import { runSystemAction } from '../state/actions';
import { shortcutTemplate, supportsTemplate } from '../shortcutTemplate';
import { useActivePolling, useLedger } from '../state/LedgerProvider';
import { useTheme } from '../theme';
import { ReceptionStatus } from './ReceptionStatus';
import { Body, Button, Card, MoreLink } from './ui';

const web = Platform.OS === 'web';
// The browser preview shows both ways; an iPhone shows only the one its iOS version can use.
const template = web || supportsTemplate(Platform.Version);
const manual = web || !template;
type Ledger = NonNullable<AppSnapshot['ledger']>;
// Connectable sources are the selected, supported ones; support is read from metadata. Only card messages have a trigger phrase.
const automationSources = (snapshot: AppSnapshot, ledger: Ledger) =>
  snapshot.metadata.sources.filter(source => source.isSupported && ledger.settings.sources.includes(source.raw));

function CopyButton({ label, accessibilityLabel, text }: { label: string; accessibilityLabel: string; text: string }) {
  const [notice, setNotice] = useState<string | null>(null);
  const theme = useTheme();
  const copy = async () => {
    const failure = await runSystemAction(() => Clipboard.setStringAsync(text), '복사하지 못했어요. 문구를 길게 눌러 직접 복사해주세요.');
    setNotice(failure ?? '복사했어요.');
  };
  return <>
    <Button label={label} accessibilityLabel={accessibilityLabel} onPress={() => void copy()} />
    {notice && <Text accessibilityLiveRegion="polite" style={{ color: notice === '복사했어요.' ? theme.calm : theme.exceeded, fontSize: 14 }}>{notice}</Text>}
  </>;
}

function Opener({ label, action, failure, webNote }: { label: string; action: () => Promise<unknown>; failure: string; webNote: string }) {
  const [notice, setNotice] = useState<string | null>(null);
  const theme = useTheme();
  // The browser cannot open Settings or Shortcuts, so it only explains what happens on iPhone.
  if (web) return <Body>{label} · {webNote}</Body>;
  return <>
    <Pressable accessibilityRole="link" onPress={() => void runSystemAction(action, failure).then(setNotice)} style={{ minHeight: 44, justifyContent: 'center' }}>
      <Text style={{ color: theme.ink, fontSize: 16, textDecorationLine: 'underline' }}>{label}</Text>
    </Pressable>
    {notice && <Text accessibilityRole="alert" style={{ color: theme.exceeded, fontSize: 14 }}>{notice}</Text>}
  </>;
}

export function DisplayGuide({ snapshot }: { snapshot: AppSnapshot }) {
  const theme = useTheme();
  const { store, refreshing } = useLedger();
  return <>
    <Card title="실시간 지출">
      {web
        ? <Body>iPhone에서 가능한 기능이에요. 이 미리보기는 화면 디자인만 보여주고 실제 잠금화면에는 표시되지 않아요.</Body>
        : <Text style={{ color: theme.ink, fontSize: 16 }}>{snapshot.activityEnabled ? '✓ 잠금화면에 표시할 수 있어요' : '설정에서 허용해주세요'}</Text>}
      {!web && snapshot.ledger?.onboardingCompleted && <Button label="잠금화면에서 보기" disabled={refreshing} onPress={() => void store.refreshActivity()} />}
      {!web && snapshot.activityNotice && <Text accessibilityRole="alert" style={{ color: theme.exceeded, fontSize: 14 }}>{snapshot.activityNotice}</Text>}
      <Opener label="AYR 설정 열기" action={() => Linking.openSettings()} failure="설정 앱을 열지 못했어요. 설정 앱에서 AYR을 직접 찾아 열어주세요."
        webNote="iPhone에서 설정 앱이 열려요." />
    </Card>
    <Card title="잠금화면 위젯">
      <Body>1. 잠금화면을 길게 누르고 사용자화를 선택하세요.</Body>
      <Body>2. 잠금화면 → 위젯 추가 → AYR을 선택하세요.</Body>
      <Body>3. 오늘 쓴 돈과 한마디가 보이는 위젯을 추가하세요.</Body>
      <MoreLink topic="display" />
    </Card>
  </>;
}

function TemplateCard() {
  const [failure, setFailure] = useState<string | null>(null);
  const theme = useTheme();
  const open = () => runSystemAction(() => Linking.openURL(shortcutTemplate.url), '단축어를 열지 못했어요. 인터넷 연결을 확인하고 다시 눌러주세요.');
  return <Card title="단축어 하나만 받으면 돼요">
    <Button tone="primary" label="단축어 받기" onPress={() => void open().then(setFailure)} />
    {failure && <Text accessibilityRole="alert" style={{ color: theme.exceeded, fontSize: 14 }}>{failure}</Text>}
    <Body>1. 열린 화면에서 단축어 추가를 누르세요.</Body>
    <Body>2. 단축어 앱의 보관함에서 자동화를 누르세요.</Body>
    <Body>{`3. ${shortcutTemplate.name}이라고 적힌 스위치 ${shortcutTemplate.switches}개를 모두 켜세요. 고른 결제 수단만 더해져요.`}</Body>
    <Body small>전에 만든 AYR 자동화가 있으면 꺼주세요.</Body>
  </Card>;
}

export function AutomationGuide({ snapshot }: { snapshot: AppSnapshot }) {
  const theme = useTheme();
  const ledger = snapshot.ledger;
  if (!ledger) return null;
  const sources = automationSources(snapshot, ledger);
  return <>
    <Card title="한 번 연결하면, 알아서.">
      <Body>{template ? '결제 문자나 알림이 오면 자동으로 더해지게 단축어를 연결해요.' : '아래 순서대로 단축어 자동화를 설정해주세요.'}</Body>
      {web && <Body small>자동화는 iPhone의 단축어 앱에서 만들어요. 이 미리보기는 안내 화면만 보여줘요.</Body>}
    </Card>
    {sources.length === 0 && <Card title="연결할 수단이 없어요"><Body>온보딩이나 설정에서 연결할 수 있는 결제 수단을 먼저 선택해주세요.</Body></Card>}
    {template && sources.length > 0 && <TemplateCard />}
    {sources.map(source => <Card key={source.raw} title={source.title}>
      {manual && source.filterKeyword && <>
        <Text selectable style={{ color: theme.ink, fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }), fontSize: 16 }}>{source.filterKeyword}</Text>
        <CopyButton label="연결 문구 복사" accessibilityLabel={`${source.title} 연결 문구 복사`} text={source.filterKeyword} />
      </>}
      <Body small>{source.instructions}</Body>
    </Card>)}
    {manual && sources.some(source => source.filterKeyword) && <Card title={web ? 'iOS 26 이하는 직접 만들어요' : '공통 설정 순서'}>
      <Body>선택한 수단의 연결 문구를 복사한 뒤 같은 순서로 설정해주세요.</Body>
      <Opener label="1. 단축어 앱 열기" action={() => Linking.openURL('shortcuts://')} failure="단축어 앱을 열지 못했어요. 단축어 앱을 직접 열어주세요."
        webNote="iPhone에서 단축어 앱이 열려요." />
      <Body>2. 자동화 탭에서 새 자동화를 만들고 메시지를 선택하세요.</Body>
      <Body>3. 메시지에 포함되는 문구에 복사한 문구를 붙여 넣고, 즉시 실행을 선택하세요.</Body>
      <Body>4. 동작에서 AYR 결제 처리를 추가하세요.</Body>
      <Body>5. 문자 본문에 단축어 입력의 메시지 본문을 연결하세요. 고정된 문구를 입력하지 마세요.</Body>
    </Card>}
    <Card><Body>AYR 결제 처리 말고 다른 동작은 추가하지 마세요.</Body><MoreLink topic="sms" /></Card>
  </>;
}

// The last automation call is global: it is whatever the ledger says, not a result of this screen's own action.
export function ConnectionCheck({ snapshot }: { snapshot: AppSnapshot }) {
  const theme = useTheme();
  const { store } = useLedger();
  // While this check is on screen and the app is active, read the ledger every 3 seconds.
  useActivePolling(3000);
  const ledger = snapshot.ledger;
  if (!ledger) return null;
  const selected = automationSources(snapshot, ledger);
  const sources = selected.filter(source => source.filterKeyword);
  return <>
    {selected.length > sources.length && <Card><Body>앱 알림으로 받는 수단은 미리 확인할 수 없어요. 다음 평소 결제 때 금액이 더해지는지 봐주세요.</Body></Card>}
    {(sources.length > 0 || selected.length === 0) && <Card>
      <Body>선택한 수단의 확인용 문구를 복사해 나에게 문자로 보내보세요. 오늘 쓴 돈에는 더해지지 않아요.</Body>
      {sources.length === 0 && <Body>온보딩이나 설정에서 연결할 수 있는 결제 수단을 먼저 선택해주세요.</Body>}
    </Card>}
    {sources.map(source => <Card key={source.raw} title={source.title}>
      <Text selectable style={{ color: theme.ink, fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }), fontSize: 16 }}>{source.testText}</Text>
      <CopyButton label="확인용 문구 복사" accessibilityLabel={`${source.title} 확인용 문구 복사`} text={source.testText} />
    </Card>)}
    <Card title="마지막 자동화 호출">
      <Button label="다시 확인하기" onPress={() => void store.reload()} />
      <ReceptionStatus ledger={ledger} />
      {simulateTestReception && <>
        <Button label="미리보기: 확인용 문자 도착 시뮬레이션" onPress={() => { simulateTestReception?.(); void store.reload(); }} />
        {ledger.lastAttempt?.status === 'test' && <Body small>미리보기 시뮬레이션이에요. 실제 문자 자동화 결과가 아니에요.</Body>}
      </>}
    </Card>
    <Card><Body>나에게 보낸 문자로는 자동화가 실행되지 않을 수도 있어요. 확인은 설정을 마친 뒤 다음 평소 결제 때 해도 돼요.</Body><MoreLink topic="missed" /></Card>
  </>;
}
