import type { Meta, StoryObj } from '@storybook/react-vite';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './card';
import { Badge } from './badge';

const meta = {
  title: 'Design System/Card',
  component: Card,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof Card>;

export default meta;
type Story = StoryObj<typeof meta>;

export const FinanceCard: Story = {
  render: () => (
    <Card className="w-[340px]">
      <CardHeader>
        <div className="flex items-center justify-between"><CardTitle>Total balance</CardTitle><Badge variant="success">On track</Badge></div>
        <CardDescription>Your salary, spending, and savings plan.</CardDescription>
      </CardHeader>
      <CardContent><strong className="text-3xl">₹84,250</strong></CardContent>
    </Card>
  ),
};
