import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { TripTransactionRow } from '../TripTransactionRow';
import { TransactionDetailPanel } from '../TransactionDetailPanel';
import { LIGHT_THEME } from '../../utils/theme';
import { getTranslations } from '../../utils/i18n';

jest.mock('@expo/vector-icons/Feather', () => {
  const React = require('react');
  return function MockFeather(props: { name: string }) {
    return React.createElement('span', { 'data-icon': props.name });
  };
});

jest.mock('../CategoryIcon', () => ({
  CategoryIcon: () => null,
}));

jest.mock('../BottomSheet', () => ({
  BottomSheet: ({ visible, children }: any) => (visible ? children : null),
}));

describe('Shared Trips UI Components', () => {
  const t = getTranslations('en');

  it('TripTransactionRow renders original currency and approximate display amount', () => {
    const container = document.createElement('div');
    const root = createRoot(container);

    act(() => {
      root.render(
        React.createElement(TripTransactionRow, {
          item: {
            id: 'tt-1',
            trip_id: 'trip-1',
            user_id: 'u1',
            paid_by_user_id: 'u2',
            recorder_name: 'Alice',
            type: 'expense',
            amount: 230,
            currency: 'JPY',
            original_amount: 1000,
            exchange_rate: 0.23,
            base_amount: 230,
            category_id: 'c1',
            note: 'Sushi dinner',
            date: '2026-04-02',
          },
          tripBaseCurrency: 'THB',
          displayCurrency: 'USD',
          displayAmount: 6.5,
          members: [
            {
              id: 'm1',
              trip_id: 'trip-1',
              user_id: 'u1',
              role: 'owner',
              status: 'accepted',
              invited_by_user_id: null,
              invited_email: 'alice@test.com',
              display_name: 'Alice',
              joined_at: null,
            },
            {
              id: 'm2',
              trip_id: 'trip-1',
              user_id: 'u2',
              role: 'member',
              status: 'accepted',
              invited_by_user_id: 'u1',
              invited_email: 'bob@test.com',
              display_name: 'Bob',
              joined_at: null,
            },
          ],
          lang: 'en',
          theme: LIGHT_THEME,
          t,
          onPress: jest.fn(),
        })
      );
    });

    const text = container.textContent || '';
    expect(text).toContain('Sushi dinner');
    expect(text).toContain('1,000');
    expect(text).toContain('≈');
    expect(text).toContain('$6.50');

    act(() => root.unmount());
  });

  it('TransactionDetailPanel hides Edit and shows Part of trip banner for mirrored transactions', () => {
    const container = document.createElement('div');
    const root = createRoot(container);

    act(() => {
      root.render(
        React.createElement(TransactionDetailPanel, {
          transaction: {
            id: 'tx-1',
            type: 'expense',
            amount: 230,
            currency: 'JPY',
            original_amount: 1000,
            exchange_rate: 0.23,
            base_amount: 230,
            category: 'Food',
            note: 'Sushi dinner',
            date: '2026-04-02',
            trip_transaction_id: 'tt-1',
          },
          currency: 'THB',
          lang: 'en',
          theme: LIGHT_THEME,
          t,
          isDesktop: true,
          linkedTripName: 'Tokyo 2026',
          onOpenTrip: jest.fn(),
          onClose: jest.fn(),
          onEdit: jest.fn(),
          onDelete: jest.fn(async () => {}),
        })
      );
    });

    const text = container.textContent || '';
    expect(text).toContain(t.partOfTrip);
    expect(text).toContain('Tokyo 2026');
    expect(text).toContain(t.editInTrip);
    const buttonLabels = Array.from(container.querySelectorAll('button')).map((b) =>
      (b.textContent || '').trim()
    );
    expect(buttonLabels).not.toContain(t.edit);
    expect(buttonLabels).toContain(t.delete);

    act(() => root.unmount());
  });
});
