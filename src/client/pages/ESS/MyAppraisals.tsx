import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { Button, EmptyState, LoadingState, PageHeader, Panel, Status, Table, textAction } from '@/components/ui';
import { useMyAppraisals } from './useMyAppraisals';

const isOpen = (status: string) => status === 'SELF_EVALUATION_PENDING' || status === 'PENDING';

export default function MyAppraisals() {
  const navigate = useNavigate();
  const { appraisals, isLoading, isError, refetch } = useMyAppraisals();

  if (isLoading && !isError) return <LoadingState />;

  const waiting = appraisals.filter((a) => isOpen(a.status));
  const others = appraisals.filter((a) => !isOpen(a.status));

  return (
    <div className="space-y-6">
      <PageHeader title="My reviews" description="Write your self review and read the ones that are finished." />

      {isError && <EmptyState title="Your reviews did not load" action={<Button onClick={() => refetch()}>Try again</Button>} />}
      {!isError && appraisals.length === 0 && <EmptyState title="No reviews yet">HR starts a review. It shows here when it is your turn.</EmptyState>}

      {waiting.map((review) => (
        <Panel key={review.id}>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-medium">{review.reviewPeriod}</h2>
              <p className="text-sm text-muted-foreground">
                Your self review comes first{review.dueDate ? `. ${new Date(review.dueDate) < new Date() ? 'It was due on' : 'Send it by'} ${format(new Date(review.dueDate), 'd MMMM yyyy')}` : ''}.
              </p>
            </div>
            <Button onClick={() => navigate(`/performance/evaluate/${review.id}`)}>Write my review</Button>
          </div>
        </Panel>
      ))}

      {others.length > 0 && (
        <Panel title="Sent and finished" flush>
          <Table minWidth={0} head={['Period', 'Status', <span key="s" className="block text-right">Score</span>, <span key="o" className="sr-only">Open</span>]}>
            {others.map((review) => (
              <tr key={review.id}>
                <td className="font-medium">{review.reviewPeriod}</td>
                <td><Status value={review.status} /></td>
                <td className="text-right tabular-nums">{review.status === 'COMPLETED' && review.rating ? `${review.rating} of 5` : 'Not yet'}</td>
                <td className="text-right">
                  <button type="button" className={textAction} onClick={() => navigate(`/performance/evaluate/${review.id}`)}>Open</button>
                </td>
              </tr>
            ))}
          </Table>
        </Panel>
      )}
    </div>
  );
}
