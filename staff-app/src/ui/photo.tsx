import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { ActivityIndicator, Alert, Image, Linking, Platform, Pressable, View } from 'react-native';
import { fileUrl, uploadPhoto } from '../lib/api';
import { useUi } from '../lib/prefs';
import { errorText, Icon, Notice, TextLink, Txt } from './kit';

type Source = 'camera' | 'library';

/** Asks for the camera or the photo library, uploads the photo, and gives back its path. Null when the person stops. */
export const usePhoto = (square = false) => {
  const { t } = useUi();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const take = async (source: Source) => {
    if (source === 'camera') {
      const allowed = await ImagePicker.requestCameraPermissionsAsync();
      if (!allowed.granted) {
        Alert.alert(t('Let the app use the camera'), t('Open settings and allow the camera.'), [
          { text: t('Cancel'), style: 'cancel' }, { text: t('Open settings'), onPress: () => Linking.openSettings() }
        ]);
        return null;
      }
    }
    const options: ImagePicker.ImagePickerOptions = { mediaTypes: 'images', quality: 0.5, allowsEditing: square, aspect: square ? [1, 1] : undefined };
    const result = source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
    return result.canceled ? null : result.assets[0].uri;
  };

  const choose = () => new Promise<Source | null>((done) => {
    if (Platform.OS === 'web') return done('library');
    Alert.alert(t('Add a photo'), undefined, [
      { text: t('Take a photo'), onPress: () => done('camera') },
      { text: t('Choose from my photos'), onPress: () => done('library') },
      { text: t('Cancel'), style: 'cancel', onPress: () => done(null) }
    ], { cancelable: true, onDismiss: () => done(null) });
  });

  const add = async () => {
    setError('');
    const source = await choose();
    const uri = source && await take(source);
    if (!uri) return null;
    setBusy(true);
    try {
      return await uploadPhoto(uri);
    } catch (e) {
      setError(errorText(e));
      return null;
    } finally {
      setBusy(false);
    }
  };
  return { add, busy, error };
};

export const PhotoField = ({ label, value, onChange }: { label: string; value: string; onChange: (path: string) => void }) => {
  const { c, t } = useUi();
  const { add, busy, error } = usePhoto();
  const press = async () => {
    const path = await add();
    if (path) onChange(path);
  };
  return (
    <View style={{ gap: 10 }}>
      {value ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Image source={{ uri: fileUrl(value) }} style={{ width: 72, height: 72, borderRadius: 14, backgroundColor: c.neutral }} accessibilityLabel={t('Added photo')} />
          <Txt weight={500} style={{ flex: 1 }}>{t('Photo added')}</Txt>
          <TextLink onPress={() => onChange('')} color={c.onBad}>{t('Remove')}</TextLink>
        </View>
      ) : (
        <Pressable
          role="button" onPress={press} disabled={busy}
          style={({ pressed }) => ({ minHeight: 64, borderWidth: 1, borderStyle: 'dashed', borderColor: c.fieldLine, borderRadius: 16, backgroundColor: c.field, flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}
        >
          {busy ? <ActivityIndicator color={c.pri} /> : <Icon name="camera" color={c.pri} />}
          <Txt weight={500} color={c.pri}>{busy ? t('Sending the photo') : label}</Txt>
        </Pressable>
      )}
      {error ? <Notice tone="bad">{t(error)}</Notice> : null}
    </View>
  );
};
