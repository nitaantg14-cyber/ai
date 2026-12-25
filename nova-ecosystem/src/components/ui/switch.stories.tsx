import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Switch } from './switch';

const meta = {
  title: 'Design System/Switch',
  component: Switch,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof Switch>;

export default meta;
type Story = StoryObj<typeof meta>;

export const PrivacyToggle: Story = {
  render: () => {
    const [checked, setChecked] = useState(true);
    return <label className="flex items-center gap-3 text-sm"><Switch checked={checked} onCheckedChange={setChecked} aria-label="Hide amounts" />{checked ? 'Amounts hidden' : 'Amounts visible'}</label>;
  },
};
