import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { currentStage, jobsAt } from '../../src/domain/rules.ts';
import { lasted } from '../../src/format.ts';
import { useSession } from '../../src/store.tsx';
import { Card, Chip, Screen, Section, Slide, T, Tag } from '../../src/ui/base.tsx';
import { PieceHead } from '../../src/screens/ProductionHome.tsx';

export default function Floor() {
  const { orders, today, catalog } = useSession();
  const router = useRouter();
  const [only, setOnly] = useState<string>();
  const board = catalog.stages.map((stage) => ({ stage, jobs: jobsAt(orders, today, stage) }));
  return (
    <Screen title="Workshop" sub="Every piece being made, by stage">
      <Slide>
        <Chip label="All" count={board.reduce((n, b) => n + b.jobs.length, 0)} on={!only} onPress={() => setOnly(undefined)} />
        {board.map((b) => <Chip key={b.stage} label={b.stage} count={b.jobs.length} on={only === b.stage} onPress={() => setOnly(b.stage)} />)}
      </Slide>
      {board.filter((b) => !only || b.stage === only).map(({ stage, jobs }) => (
        <Section key={stage} title={stage} count={jobs.length}>
          {jobs.map(({ order, line }) => {
            const now = currentStage(line);
            return (
              <Card key={line.id} onPress={() => router.push(`/order/${order.id}`)} label={`${line.item}, ${order.customer}`}>
                <PieceHead order={order} line={line} />
                {line.problem
                  ? <Tag tone="late" icon="alert-triangle" label={line.problem.text} />
                  : now?.startedAt && <Tag tone="good" icon="play" label={`${now.by || 'Someone'} is on it, ${lasted(now.startedAt, Date.now())} h so far`} />}
              </Card>
            );
          })}
          {!jobs.length && <View style={{ paddingBottom: 4 }}><T v="small">Nothing at this stage.</T></View>}
        </Section>
      ))}
    </Screen>
  );
}
