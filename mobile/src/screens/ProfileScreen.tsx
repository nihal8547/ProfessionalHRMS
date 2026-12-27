import React from 'react';
import { Alert } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { resolveMediaUrl } from '../lib/api';
import { Avatar, Button, Card, Row, Screen } from '../components/ui';

export const ProfileScreen: React.FC = () => {
  const { user, company, logout } = useAuth();
  const emp = user?.employee;
  const name = emp ? `${emp.firstName} ${emp.lastName}` : user?.name || user?.email || '';

  const handleLogout = () => {
    Alert.alert('Sign out?', undefined, [
      { text: 'Stay', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: logout },
    ]);
  };

  const mine = [
    ['Phone', emp?.phone],
    ['Email', user?.email],
    ['Department', emp?.department],
    ['Qatar ID', emp?.qidNumber],
    ['Role', user?.role?.replace(/_/g, ' ')],
  ].filter((row): row is [string, string] => Boolean(row[1]));
  const ours = [
    ['Name', company?.nameEn],
    ['Arabic', company?.nameAr],
    ['CR number', company?.crNumber],
  ].filter((row): row is [string, string] => Boolean(row[1]));

  return (
    <Screen
      title={name}
      subtitle={[emp?.designation, emp?.empCode].filter(Boolean).join(', ')}
      left={<Avatar name={name} uri={resolveMediaUrl(emp?.profileImageUrl)} size={76} />}
    >
      <Card title="About me">
        {mine.map(([label, value], i) => <Row key={label} label={label} value={value} last={i === mine.length - 1} />)}
      </Card>
      {ours.length > 0 && (
        <Card title="My company">
          {ours.map(([label, value], i) => <Row key={label} label={label} value={value} last={i === ours.length - 1} />)}
        </Card>
      )}
      <Button label="Sign out" icon="log-out-outline" variant="danger" onPress={handleLogout} />
    </Screen>
  );
};
