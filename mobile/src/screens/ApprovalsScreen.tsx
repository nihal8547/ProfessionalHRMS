import React, { useCallback, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import api from '../lib/api';
import { COLORS } from '../theme/colors';
import { errorText } from '../lib/format';
import { Avatar, Button, Card, LoadFailed, Loading, Message, Screen } from '../components/ui';

const ASKS_FOR: Record<string, string> = {
  LEAVE: 'asks for leave',
  LOAN: 'asks for a loan',
  EXPENSE: 'claims money back',
  OVERTIME: 'worked overtime',
};

export const ApprovalsScreen: React.FC = () => {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  const fetchPending = useCallback(async () => {
    try {
      const res = await api.get('/approvals/pending');
      setItems(res.data?.data || []);
      setFailed(false);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { fetchPending(); }, [fetchPending]));

  const handleAction = async (item: any, action: 'APPROVE' | 'REJECT') => {
    try {
      setBusy(`${item.id}-${action}`);
      await api.post(`/approvals/${String(item.type).toLowerCase()}/${item.id}/action`, { action });
      await fetchPending();
    } catch (err: any) {
      Alert.alert('Not saved', errorText(err, 'Please try again.'));
    } finally {
      setBusy(null);
    }
  };

  return (
    <Screen
      title={loading || failed ? 'Approvals' : items.length ? `${items.length} waiting for you` : 'All done'}
      refreshing={refreshing}
      onRefresh={() => {
        setRefreshing(true);
        fetchPending();
      }}
    >
      {loading ? (
        <Loading />
      ) : failed ? (
        <LoadFailed onRetry={fetchPending} />
      ) : items.length === 0 ? (
        <Message title="Nothing is waiting" text="New requests show here." />
      ) : (
        items.map((item) => {
          const name = `${item.employee?.firstName || ''} ${item.employee?.lastName || ''}`.trim();
          return (
            <Card key={`${item.type}-${item.id}`}>
              <View style={styles.person}>
                <Avatar name={name} size={44} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{name}</Text>
                  <Text style={styles.asks}>{ASKS_FOR[item.type] || 'asks for'}</Text>
                </View>
              </View>
              <Text style={styles.what}>{item.amountOrDuration}</Text>
              <Text style={styles.details}>{item.details}</Text>
              <View style={styles.buttons}>
                <Button label="Approve" icon="checkmark" style={{ flex: 1 }} loading={busy === `${item.id}-APPROVE`} disabled={!!busy} onPress={() => handleAction(item, 'APPROVE')} />
                <Button label="Decline" variant="danger" loading={busy === `${item.id}-REJECT`} disabled={!!busy} onPress={() => handleAction(item, 'REJECT')} />
              </View>
            </Card>
          );
        })
      )}
    </Screen>
  );
};

const styles = StyleSheet.create({
  person: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  name: { fontSize: 16, fontWeight: '600', color: COLORS.text },
  asks: { fontSize: 14, color: COLORS.textMuted },
  what: { fontSize: 20, fontWeight: '600', color: COLORS.text, marginTop: 14 },
  details: { fontSize: 15, color: COLORS.textMuted, marginTop: 2 },
  buttons: { flexDirection: 'row', gap: 10, marginTop: 16 },
});
