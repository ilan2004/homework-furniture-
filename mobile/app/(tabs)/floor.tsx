import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { currentStage, jobsAt } from '../../src/domain/rules.ts';
import { useSession } from '../../src/store.tsx';
import { Card, Screen, Section, T, Tag } from '../../src/ui/base.tsx';
import { PieceHead } from '../../src/screens/ProductionHome.tsx';

export default function Floor() {
  const { orders, today, catalog } = useSession();
  const router = useRouter();
  return (
    <Screen title="Workshop" sub="Every piece being made, by stage">
      {catalog.stages.map((stage) => {
        const jobs = jobsAt(orders, today, stage);
        return (
          <Section key={stage} title={stage} count={jobs.length}>
            {jobs.map(({ order, line }) => {
              const now = currentStage(line);
              return (
                <Card key={line.id} onPress={() => router.push(`/order/${order.id}`)} label={`${line.item}, ${order.customer}`}>
                  <PieceHead order={order} line={line} />
                  {line.problem
                    ? <Tag tone="late" icon="alert-triangle" label={line.problem.text} />
                    : now?.startedAt && <Tag tone="good" icon="play" label={now.by ? `${now.by} is working on it` : 'Being worked on'} />}
                </Card>
              );
            })}
            {!jobs.length && <View style={{ paddingBottom: 4 }}><T v="small">Nothing at this stage.</T></View>}
          </Section>
        );
      })}
    </Screen>
  );
}
