import { router } from 'expo-router';
import { useUi } from '../lib/prefs';
import type { Request } from '../lib/types';
import { KIND_ICON, requestLines, STATE } from '../lib/words';
import { Chip, Item, Rows, Square } from './kit';

export const RequestRows = ({ list }: { list: Request[] }) => {
  const { t } = useUi();
  return (
    <Rows>
      {list.map((r, i) => {
        const [title, sub] = requestLines(t, r);
        const state = STATE[r.state];
        return (
          <Item
            key={r.id} last={i === list.length - 1} arrow={false} lead={<Square icon={KIND_ICON[r.kind]} />} title={title} sub={sub}
            right={<Chip tone={state?.tone}>{t(state?.word || r.state)}</Chip>} onPress={() => router.push(`/request/${r.id}`)}
          />
        );
      })}
    </Rows>
  );
};
