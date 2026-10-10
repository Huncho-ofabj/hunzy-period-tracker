import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppData } from '../types';

const STORAGE_KEY = '@luma/app-data/v1';

export interface CycleRepository {
  load(): Promise<AppData | null>;
  save(data: AppData): Promise<void>;
  clear(): Promise<void>;
}

export class AsyncStorageCycleRepository implements CycleRepository {
  async load(): Promise<AppData | null> {
    const serialized = await AsyncStorage.getItem(STORAGE_KEY);
    if (serialized === null) return null;
    try {
      return JSON.parse(serialized) as AppData;
    } catch (error) {
      throw new Error('Saved cycle data could not be read.', { cause: error });
    }
  }

  async save(data: AppData): Promise<void> {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }

  async clear(): Promise<void> {
    await AsyncStorage.removeItem(STORAGE_KEY);
  }
}

export const cycleRepository: CycleRepository = new AsyncStorageCycleRepository();
