export type Role = 'owner' | 'sales' | 'production' | 'worker' | 'delivery';
/** An ERPNext Operation, such as Cutting. The office decides which exist. */
export type Stage = string;
/** An ERPNext Branch. */
export type Showroom = string;
export type Kind = 'sofa' | 'bed' | 'table' | 'small' | 'chair';
export type Method = 'UPI' | 'Cash' | 'Card' | 'Bank';

export type User = {
  id: string;
  name: string;
  role: Role;
  /** Sales staff see only their own showroom. */
  showroom?: Showroom;
  /** Workshop staff see only their own stage. */
  stage?: Stage;
};

/** Same five fields as the hw_* fields on an ERPNext order line. */
export type Spec = { wood: string; polish: string; fabric?: string; size: string; note?: string };

export type StageLog = { stage: Stage; startedAt?: string; doneAt?: string; by?: string };

export type Line = {
  id: string;
  item: string;
  kind: Kind;
  qty: number;
  spec: Spec;
  /** False until production releases it to the workshop. */
  released: boolean;
  stages: StageLog[];
  problem?: { text: string; stage: Stage; by: string; at: string };
};

export type Payment = { amount: number; method: Method; by: string; at: string };

export type Order = {
  id: string;
  customer: string;
  phone: string;
  address: string;
  city: string;
  pincode?: string;
  showroom: Showroom;
  promised: string;
  lines: Line[];
  /** With GST. Removed for roles that may not see money. */
  total?: number;
  payments?: Payment[];
  /** Business customers billed in stages; delivery does not wait for full payment. */
  onAccount?: boolean;
  delivery?: { date: string; crewId: string };
  delivered?: { at: string; by: string; receivedBy: string; photo: string; signature: string[] };
};

export type Quote = {
  id: string;
  customer: string;
  phone: string;
  address: string;
  city: string;
  pincode?: string;
  showroom: Showroom;
  date: string;
  item: string;
  kind: Kind;
  qty: number;
  /** Other pieces on the same quotation, when the office wrote it in ERPNext. */
  more?: number;
  spec: Spec;
  total: number;
  orderId?: string;
};

/** A delivery address. India needs the PIN code and state to work out GST. */
export type Place = { line: string; city: string; pincode: string; state: string };

/** What a sales person fills in. The price is never part of it. */
export type NewQuote = {
  customer: string;
  phone: string;
  showroom: Showroom;
  code: string;
  qty: number;
  spec: Spec;
  address?: Place;
};

export type Product = { code: string; name: string; price: number; kind: Kind };
export type Catalog = {
  products: Product[];
  fabrics: Record<string, string>;
  polishes: Record<string, string>;
  stages: Stage[];
  showrooms: Showroom[];
  crews: { id: string; name: string }[];
};

/** Everything one person's phone holds. ERPNext sends exactly this. */
export type Snapshot = { user: User; orders: Order[]; quotes: Quote[]; catalog: Catalog };

export type State = { orders: Order[]; quotes: Quote[] };
export type Status = 'Late' | 'At Risk' | 'Ready' | 'On Track' | 'Delivered';
