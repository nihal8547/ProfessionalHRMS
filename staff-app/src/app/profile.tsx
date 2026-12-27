import { useState } from 'react';
import { View } from 'react-native';
import { put } from '../lib/api';
import { useMe, useSend } from '../lib/data';
import { useUi } from '../lib/prefs';
import type { Summary } from '../lib/types';
import { fullDate } from '../lib/words';
import { Avatar, Btn, Card, errorText, Facts, Field, Icon, Item, Loading, Notice, Rows, Screen, Square, Title, Txt } from '../ui/kit';
import { usePhoto } from '../ui/photo';

type Part = { phone?: string; bankName?: string; bankIban?: string; photo?: string };

export default function Profile() {
  const { c, t } = useUi();
  const { data, error, refetch } = useMe();
  const [open, setOpen] = useState<'phone' | 'bank' | null>(null);
  const photo = usePhoto(true);
  const save = useSend((part: Part) => put('/app/me', part), () => setOpen(null));
  if (!data) return <Screen title={t('Profile')} back><Loading error={error} retry={refetch} /></Screen>;
  const p = data.person;
  const name = `${p.firstName} ${p.lastName}`;
  const change = async () => {
    const path = await photo.add();
    if (path) save.mutate({ photo: path });
  };
  const problem = photo.error || (save.error && errorText(save.error));
  const edit = <Icon name="edit" size={20} color={c.pri} />;
  const toggle = (which: 'phone' | 'bank') => {
    save.reset();
    setOpen(open === which ? null : which);
  };
  return (
    <Screen title={t('Profile')} back onRefresh={refetch}>
      <View style={{ alignItems: 'center', gap: 12 }}>
        <Avatar name={name} photo={p.photo} size={96} />
        <View><Txt heading size={24} weight={600} center>{name}</Txt><Txt mut center>{`${p.designation}, ${p.department}`}</Txt></View>
        <Btn kind="sec" icon="camera" onPress={change} busy={photo.busy || (save.isPending && !open)}>{t('Change photo')}</Btn>
      </View>
      {problem ? <Notice tone="bad">{t(problem)}</Notice> : null}
      <Title>{t('You can change')}</Title>
      <Rows>
        <Item lead={<Square icon="phone" />} title={p.phone || t('No phone number')} sub={t('Phone')} right={edit} arrow={false} onPress={() => toggle('phone')} />
        <Item last lead={<Square icon="cash" />} title={p.bankName || t('No bank account')} sub={p.bankIban ? t('Bank account ending {n}', { n: p.bankIban.slice(-4) }) : t('Bank account')} right={edit} arrow={false} onPress={() => toggle('bank')} />
      </Rows>
      {open && <Edit key={open} which={open} person={p} busy={save.isPending} save={(part) => save.mutate(part)} close={() => setOpen(null)} />}
      <Title>{t('Only HR can change')}</Title>
      <Facts
        rows={[
          [t('Code'), p.empCode], [t('Qatar ID'), p.qidNumber], [t('Work email'), p.email], [t('Nationality'), p.nationality],
          [t('Joined'), fullDate(t, p.joinDate)], [t('Company'), data.company.nameEn]
        ]}
      />
    </Screen>
  );
}

function Edit({ which, person, busy, save, close }: { which: 'phone' | 'bank'; person: Summary['person']; busy: boolean; save: (part: Part) => void; close: () => void }) {
  const { t } = useUi();
  const [phone, setPhone] = useState(person.phone || '+974 ');
  const [bankName, setBank] = useState(person.bankName || '');
  const [bankIban, setIban] = useState(person.bankIban || '');
  return (
    <Card>
      {which === 'phone' ? <Field label={t('Phone')} value={phone} onChangeText={setPhone} keyboardType="phone-pad" autoFocus /> : (
        <>
          <Field label={t('Bank')} value={bankName} onChangeText={setBank} autoFocus />
          <Field label={t('IBAN')} value={bankIban} onChangeText={setIban} autoCapitalize="characters" autoCorrect={false} hint={t('It starts with QA and has 29 letters and numbers. Your pay goes here, so check it twice.')} />
        </>
      )}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Btn kind="sec" onPress={close} style={{ flex: 1 }}>{t('Cancel')}</Btn>
        <Btn busy={busy} onPress={() => save(which === 'phone' ? { phone: phone.trim() } : { bankName: bankName.trim(), bankIban })} style={{ flex: 1 }}>{t('Save')}</Btn>
      </View>
    </Card>
  );
}
