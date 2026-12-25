import type { Preview } from '@storybook/react-vite';
import '../src/tailwind.css';
import '../src/styles.css';
import '../src/ui-refresh.css';

const preview: Preview = {
  parameters: {
    layout: 'centered',
    backgrounds: {
      default: 'dark',
      values: [
        { name: 'dark', value: '#080b16' },
        { name: 'light', value: '#f5f6fb' },
      ],
    },
  },
};

export default preview;
