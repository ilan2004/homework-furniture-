import { DeliveryHome } from '../../src/screens/DeliveryHome.tsx';
import { OwnerHome } from '../../src/screens/OwnerHome.tsx';
import { ProductionHome } from '../../src/screens/ProductionHome.tsx';
import { SalesHome } from '../../src/screens/SalesHome.tsx';
import { WorkerHome } from '../../src/screens/WorkerHome.tsx';
import { useSession } from '../../src/store.tsx';

const HOME = { owner: OwnerHome, sales: SalesHome, production: ProductionHome, worker: WorkerHome, delivery: DeliveryHome };

export default function Today() {
  const { user } = useSession();
  const Home = HOME[user.role];
  return <Home />;
}
