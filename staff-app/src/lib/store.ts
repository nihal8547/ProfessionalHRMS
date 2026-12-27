import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

/** Sign-in tokens live in the phone's secure storage. The web build is only for trying the screens out. */
const web = Platform.OS === 'web';

export const readSecret = async (key: string) => (web ? localStorage.getItem(key) : SecureStore.getItemAsync(key));
export const writeSecret = async (key: string, value: string) => (web ? localStorage.setItem(key, value) : SecureStore.setItemAsync(key, value));
export const dropSecret = async (key: string) => (web ? localStorage.removeItem(key) : SecureStore.deleteItemAsync(key));
