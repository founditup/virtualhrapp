import { Bootstrap, Mutation } from '@/lib/types';
export type Props = {
  data: Bootstrap;
  mutate: Mutation;
  go: (url: string) => void;
  busy: boolean;
  revision: number;
  startCall: (uid: string, mode?: string) => Promise<void>;
};
