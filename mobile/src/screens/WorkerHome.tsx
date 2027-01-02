import { useState } from 'react';
import { View } from 'react-native';
import { currentStage, jobsAt, status, type Job } from '../domain/rules.ts';
import { clock, dueText } from '../format.ts';
import { translate, type Key } from '../i18n.ts';
import { useSession } from '../store.tsx';
import { C, STATUS_TONE } from '../theme.ts';
import { Button, Card, Chip, Chips, Empty, s, Screen, Section, T, Tag } from '../ui/base.tsx';
import { PieceArt } from '../ui/PieceArt.tsx';
import { SpecList } from '../ui/parts.tsx';

const PROBLEMS: Key[] = ['material', 'damage', 'measure', 'unclear', 'machine'];

/** One piece at a time, big enough to use with dusty hands. */
export function WorkerHome() {
  const { orders, today, user, t, lang, act } = useSession();
  const [asking, setAsking] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const jobs = jobsAt(orders, today, user.stage);
  // Stopped pieces wait at the bottom; a tapped piece comes to the top.
  const ordered = [...jobs].sort((a, b) => Number(!!a.line.problem) - Number(!!b.line.problem));
  const now = ordered.find((j) => j.line.id === openId) ?? ordered[0];
  const rest = ordered.filter((j) => j !== now);
  const title = translate(lang, user.stage!);

  if (!now) {
    return (
      <Screen title={title} sub={user.name}>
        <Card><Empty icon="coffee" title={t('noWork')} hint={t('noWorkHint')} /></Card>
      </Screen>
    );
  }

  const { order, line } = now;
  const started = currentStage(line)?.startedAt;
  const ids = { orderId: order.id, lineId: line.id };

  const footer = line.problem ? undefined : asking ? (
    <Button label={t('cancel')} kind="soft" onPress={() => setAsking(false)} />
  ) : (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      <Button big kind="late" icon="alert-triangle" label={t('problem')} onPress={() => setAsking(true)} style={{ flex: 2, paddingHorizontal: 8 }} />
      {started ? (
        <Button big kind="good" icon="check" label={t('done')} style={{ flex: 3 }}
          onPress={async () => (await act({ type: 'finish', ...ids }, `${line.item} ✓`)) && setOpenId(null)} />
      ) : (
        <Button big icon="play" label={t('start')} style={{ flex: 3 }}
          onPress={async () => (await act({ type: 'start', ...ids })) && setOpenId(line.id)} />
      )}
    </View>
  );

  return (
    <Screen title={title} sub={user.name} footer={footer}>
      {asking ? (
        <Card>
          <T v="head">{t('problemTitle')}</T>
          <T v="small">{line.item}</T>
          <Chips>
            {PROBLEMS.map((key) => (
              <Chip key={key} large on={false} label={t(key)}
                onPress={async () => {
                  // Production always reads it in English.
                  if (await act({ type: 'problem', ...ids, text: translate('en', key) }, t('stopped'))) {
                    setAsking(false);
                    setOpenId(null);
                  }
                }} />
            ))}
          </Chips>
        </Card>
      ) : (
        <Card style={{ gap: 16 }}>
          <View style={s.row}>
            <T v="strong" style={{ flexShrink: 1, color: started ? C.good : C.ink }}>{started ? `${t('working')} · ${clock(started)}` : t('doNext')}</T>
            <Tag label={dueText(today, order.promised, lang)} tone={STATUS_TONE[status(order, today)]} />
          </View>
          <View style={{ alignItems: 'center', backgroundColor: C.bg, borderRadius: 12, paddingVertical: 14 }}>
            <PieceArt kind={line.kind} spec={line.spec} width={210} />
          </View>
          <View>
            <T v="title">{line.item}</T>
            <T v="body" style={{ color: C.sub }}>{line.qty} {line.qty > 1 || lang !== 'en' ? t('pieces') : 'piece'} · {order.customer}</T>
          </View>
          {line.problem && <Tag tone="late" icon="alert-triangle" label={t('stopped')} />}
          <SpecList kind={line.kind} spec={line.spec} />
        </Card>
      )}
      {!asking && rest.length > 0 && (
        <Section title={t('after')} count={rest.length}>
          {rest.map((j) => <NextJob key={j.line.id} job={j} onPress={() => setOpenId(j.line.id)} />)}
        </Section>
      )}
    </Screen>
  );
}

function NextJob({ job: { order, line }, onPress }: { job: Job; onPress: () => void }) {
  const { today, t, lang } = useSession();
  return (
    <Card onPress={onPress} label={line.item} style={{ flexDirection: 'row', alignItems: 'center' }}>
      <PieceArt kind={line.kind} spec={line.spec} width={72} />
      <View style={{ flex: 1, gap: 4 }}>
        <T v="strong">{line.qty > 1 ? `${line.qty} × ` : ''}{line.item}</T>
        {line.problem
          ? <Tag tone="late" icon="alert-triangle" label={t('problem')} />
          : <Tag label={dueText(today, order.promised, lang)} tone={STATUS_TONE[status(order, today)]} />}
      </View>
    </Card>
  );
}
