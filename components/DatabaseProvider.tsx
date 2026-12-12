import React from 'react';
import { SQLiteProvider } from 'expo-sqlite';
import { initializeCycleSchema } from '../database/schema';

export function DatabaseProvider({ children }: React.PropsWithChildren) {
  return (
    <SQLiteProvider databaseName="luma.db" onInit={initializeCycleSchema}>
      {children}
    </SQLiteProvider>
  );
}
