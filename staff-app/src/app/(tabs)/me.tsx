import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useMe } from '../../lib/data';
import { useUi } from '../../lib/prefs';
import { daysBetween, today } from '../../lib/time';
import { monthName, number, PAPER } from '../../lib/words';
import { Avatar, Chip, Icon, IconBtn, Item, k, Loading, Rows, Screen, Square, Txt } from '../../ui/kit';

export default function Me() {
  const { c, t } = useUi();
  const { data, error, refetch } = useMe();
  if (!data) return <Screen title={t('Me')} onRefresh={refetch}><Loading error={error} retry={refetch} /></Screen>;
  const { person, company, leave, lastPayslip, nextPaper, lastReview, canApprove, approvals } = data;
  const left = nextPaper ? daysBetween(today(), nextPaper.ends) : null;
  const paper = nextPaper && (nextPaper.title || t(PAPER[nextPaper.type] || nextPaper.type));
  return (
    <Screen title={t('Me')} onRefresh={refetch} right={<IconBtn icon="gear" label={t('Settings')} onPress={() => router.push('/settings')} color={c.pri} />}>
      <Pressable role="link" aria-label={t('Profile')} onPress={() => router.push('/profile')} style={({ pressed }) => [{ backgroundColor: c.deep, borderRadius: 22, padding: 18, flexDirection: 'row', alignItems: 'center', gap: 16 }, pressed && k.pressed]}>
        <Avatar name={`${person.firstName} ${person.lastName}`} photo={person.photo} size={68} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Txt size={21} weight={600} color={c.white}>{`${person.firstName} ${person.lastName}`}</Txt>
          <Txt color={c.pale}>{`${person.designation}, ${person.empCode}`}</Txt>
          <Txt color={c.pale}>{company.nameEn}</Txt>
        </View>
        <Icon name="right" color={c.white} />
      </Pressable>
      <Rows>
        <Item lead={<Square icon="id" />} title={t('ID card')} sub={t('Show it at the gate')} onPress={() => router.push('/id-card')} />
        <Item lead={<Square icon="cash" />} title={t('Payslips')} sub={lastPayslip ? t('{month} is ready', { month: monthName(t, `${lastPayslip.year}-${String(lastPayslip.month).padStart(2, '0')}`) }) : t('Nothing yet')} onPress={() => router.push('/payslips')} />
        <Item lead={<Square icon="plane" />} title={t('Leave')} sub={t('{n} days left', { n: number(leave.left) })} onPress={() => router.push('/leave')} />
        <Item
          lead={<Square icon="doc" bg={left !== null && left <= 60 ? c.wait : undefined} fg={left !== null && left <= 60 ? c.onWait : undefined} />} title={t('Papers')} onPress={() => router.push('/papers')}
          sub={left === null ? t('Papers and letters') : left < 0 ? t('{paper} has ended', { paper: paper! }) : t('{paper} ends in {n} days', { paper: paper!, n: left })}
        />
        <Item
          last lead={<Square icon="star" />} title={t('Reviews')} onPress={() => router.push('/reviews')}
          sub={!lastReview ? t('Nothing yet') : lastReview.rating ? t('Last one: {n} of 5', { n: lastReview.rating }) : t(['SELF_EVALUATION_PENDING', 'OVERDUE'].includes(lastReview.status) ? 'Write your part' : 'With your manager')}
        />
      </Rows>
      {canApprove && (
        <Rows>
          <Item last lead={<Square icon="check" />} title={t('Approvals')} sub={t('Requests from staff')} right={approvals > 0 ? <Chip tone="wait">{String(approvals)}</Chip> : undefined} onPress={() => router.push('/approvals')} />
        </Rows>
      )}
      <Rows><Item last lead={<Square icon="gear" />} title={t('Settings')} sub={t('Language, alerts, password')} onPress={() => router.push('/settings')} /></Rows>
    </Screen>
  );
}
