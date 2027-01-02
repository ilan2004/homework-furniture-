import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/**
 * The sign-in key goes in the phone's keychain. Browsers have none, so the web
 * build, which is for testing only, falls back to ordinary storage.
 */
const KEY = 'homework.phone.key';
const web = Platform.OS === 'web';
const options = { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY };

export const readKey = () => (web ? AsyncStorage.getItem(KEY) : SecureStore.getItemAsync(KEY, options));
export const keepKey = (key: string) => (web ? AsyncStorage.setItem(KEY, key) : SecureStore.setItemAsync(KEY, key, options));
export const dropKey = () => (web ? AsyncStorage.removeItem(KEY) : SecureStore.deleteItemAsync(KEY, options));
