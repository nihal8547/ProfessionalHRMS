import { Image, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { fileUrl } from '../lib/api';
import { useMe } from '../lib/data';
import { useUi } from '../lib/prefs';
import { Avatar, Loading, Sadu, Screen, Txt } from '../ui/kit';

const INK = '#12302F';
const MUT = '#4C6362';

/** Always a light card, also on a dark screen, so the guard's scanner can read the code. */
export default function IdCard() {
  const { t } = useUi();
  const { data, error, refetch } = useMe();
  if (!data) return <Screen title={t('ID card')} back dark><Loading error={error} retry={refetch} light /></Screen>;
  const { person: p, company } = data;
  const name = `${p.firstName} ${p.lastName}`;
  // The same words as the QR code on the ID card in the HRMS, so one scanner reads both.
  const code = JSON.stringify({ v: 1, type: 'HRMS_QATAR_CORP_CREDENTIAL', empCode: p.empCode, name, qid: p.qidNumber, company: company.nameEn });
  return (
    <Screen title={t('ID card')} back dark>
      <View style={{ borderRadius: 28, overflow: 'hidden', backgroundColor: '#fff' }}>
        <View style={{ paddingVertical: 18, paddingHorizontal: 22, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          {company.logoUrl ? <Image source={{ uri: fileUrl(company.logoUrl) }} accessibilityLabel={company.nameEn} resizeMode="contain" style={{ width: 40, height: 40 }} /> : null}
          <Txt size={16} weight={600} color={INK} style={{ flex: 1 }}>{company.nameEn}</Txt>
          {company.nameAr ? <Txt size={16} weight={600} color={INK} style={{ flex: 1, textAlign: 'right', writingDirection: 'rtl' }}>{company.nameAr}</Txt> : null}
        </View>
        <Sadu height={12} />
        <View style={{ padding: 22, alignItems: 'center', gap: 14 }}>
          <Avatar name={name} photo={p.photo} size={112} />
          <View><Txt heading size={26} weight={600} color={INK} center>{name}</Txt><Txt size={16} color={MUT} center>{`${p.designation}, ${p.department}`}</Txt></View>
          <View role="img" aria-label={t('QR code')} style={{ padding: 8 }}><QRCode value={code} size={164} color={INK} backgroundColor="#fff" ecl="M" /></View>
          <View style={{ alignSelf: 'stretch' }}>
            {[[t('Code'), p.empCode], [t('Qatar ID'), p.qidNumber]].map(([label, value]) => (
              <View key={label} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderTopWidth: 1, borderTopColor: '#D8E2E0' }}><Txt color={MUT}>{label}</Txt><Txt weight={500} color={INK}>{value}</Txt></View>
            ))}
          </View>
          <Txt size={14} color={MUT} center>{t('For the guard to check you. It does not mark attendance.')}</Txt>
        </View>
      </View>
    </Screen>
  );
}
